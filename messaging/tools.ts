import { Type, type FunctionDeclaration, type Schema } from "@google/genai";
import {
  ESSENTIAL_FIELDS,
  addDays,
  applyMemoryUpdates,
  daysUntil,
  estimateShelfDays,
  forgetField,
  localDate,
  missingEssential,
  newId,
  normalizeName,
  publicProfile,
  userZone,
  type EssentialField,
  type IngredientUse,
  type InventoryItem,
  type MemoryUpdate,
  type PlannedMeal,
  type ReceiptDraft,
  type StoragePlace,
  type UserDoc,
} from "./domain";
import { generateJson, jsonObject } from "./gemini";
import { PLANNER_PROMPT } from "./prompts/planner";
import { assessNeeds } from "../lib/quantities";
import { newRecipeToken, normalizeSteps, recipeUrl } from "../lib/recipe";
import { publishRecipeLink, toPublicRecipe } from "../lib/recipe-store";
import type { Store } from "./store";

export type ToolSession = { user: UserDoc; deleted: boolean };

const storageEnum = { type: Type.STRING, enum: ["fridge", "freezer", "pantry"] } satisfies Schema;
const ingredientSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    name: { type: Type.STRING },
    quantity: { type: Type.NUMBER, nullable: true },
    unit: { type: Type.STRING, nullable: true },
    optional: { type: Type.BOOLEAN, nullable: true },
  },
  required: ["name"],
};

function fn(name: string, description: string, parameters?: Schema): FunctionDeclaration {
  return { name, description, parameters: parameters ?? { type: Type.OBJECT, properties: {} } };
}

export const TOOL_DECLARATIONS: FunctionDeclaration[] = [
  fn("getInventory", "List this user's groceries. Optionally only those expiring within withinDays.", {
    type: Type.OBJECT,
    properties: { withinDays: { type: Type.NUMBER, nullable: true } },
  }),
  fn("addIngredients", "Add groceries the user confirmed they have. Do not invent quantities.", {
    type: Type.OBJECT,
    properties: {
      items: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            quantity: { type: Type.NUMBER, nullable: true },
            unit: { type: Type.STRING, nullable: true },
            storage: storageEnum,
            expiresOn: { type: Type.STRING, nullable: true },
            purchasedOn: { type: Type.STRING, nullable: true },
          },
          required: ["name"],
        },
      },
    },
    required: ["items"],
  }),
  fn("updateIngredient", "Change one grocery. Pass quantity to set the remaining amount, or delta to add/subtract. Use the stored quantity when the user says they used half.", {
    type: Type.OBJECT,
    properties: {
      id: { type: Type.STRING, nullable: true },
      name: { type: Type.STRING, nullable: true },
      quantity: { type: Type.NUMBER, nullable: true },
      delta: { type: Type.NUMBER, nullable: true },
      unit: { type: Type.STRING, nullable: true },
      storage: storageEnum,
      expiresOn: { type: Type.STRING, nullable: true },
    },
  }),
  fn("removeIngredient", "Remove one grocery the user says is gone. If the name matches several items, this fails instead of deleting all of them.", {
    type: Type.OBJECT,
    properties: { id: { type: Type.STRING, nullable: true }, name: { type: Type.STRING, nullable: true } },
  }),
  fn("getExpiringIngredients", "List groceries whose estimated date is within withinDays. Estimates are not safety deadlines.", {
    type: Type.OBJECT,
    properties: { withinDays: { type: Type.NUMBER, nullable: true } },
  }),
  fn("createUserProfile", "Ensure the current user has a profile. Cannot create a profile for anyone else."),
  fn("getUserProfile", "Read the current user's saved profile, preferences, and onboarding status."),
  fn("updateUserProfile", "Update name, household size, timezone, skill, equipment, or goals for the current user.", {
    type: Type.OBJECT,
    properties: {
      preferredName: { type: Type.STRING, nullable: true },
      householdSize: { type: Type.NUMBER, nullable: true },
      timezone: { type: Type.STRING, nullable: true },
      skillLevel: { type: Type.STRING, nullable: true },
      equipment: { type: Type.ARRAY, items: { type: Type.STRING }, nullable: true },
      goals: { type: Type.ARRAY, items: { type: Type.STRING }, nullable: true },
    },
  }),
  fn("getOnboardingStatus", "Read onboarding status and which essential questions are still open."),
  fn("updateOnboardingStatus", "Pause, decline, resume, or complete onboarding. Completing fails while essential fields are still missing. skippedFields must be essential field names the user chose to skip.", {
    type: Type.OBJECT,
    properties: {
      status: { type: Type.STRING, nullable: true },
      skippedFields: { type: Type.ARRAY, items: { type: Type.STRING }, nullable: true },
      lastQuestion: { type: Type.STRING, nullable: true },
    },
  }),
  fn("getMissingOnboardingFields", "List essential onboarding fields that are neither answered nor skipped."),
  fn("saveUserMemory", "Save structured memory updates for the current user. Allergies require evidence from the user's own words. Temporary facts are not written into the profile.", {
    type: Type.OBJECT,
    properties: {
      updates: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            field: { type: Type.STRING },
            value: { type: Type.STRING, nullable: true },
            operation: { type: Type.STRING },
            duration: { type: Type.STRING },
            confidence: { type: Type.NUMBER, nullable: true },
            evidence: { type: Type.STRING, nullable: true },
            needsConfirmation: { type: Type.BOOLEAN, nullable: true },
          },
          required: ["field", "operation", "duration"],
        },
      },
    },
    required: ["updates"],
  }),
  fn("updateUserPreferences", "Update non-allergy food preferences: restrictions, dislikes, favorites, cuisines, and pantry staples.", {
    type: Type.OBJECT,
    properties: {
      restrictions: { type: Type.ARRAY, items: { type: Type.STRING }, nullable: true },
      dislikedIngredients: { type: Type.ARRAY, items: { type: Type.STRING }, nullable: true },
      favoriteIngredients: { type: Type.ARRAY, items: { type: Type.STRING }, nullable: true },
      favoriteCuisines: { type: Type.ARRAY, items: { type: Type.STRING }, nullable: true },
      favoriteMeals: { type: Type.ARRAY, items: { type: Type.STRING }, nullable: true },
      commonPantryIngredients: { type: Type.ARRAY, items: { type: Type.STRING }, nullable: true },
      preferredCookingMinutes: { type: Type.NUMBER, nullable: true },
    },
  }),
  fn("updateNotificationPreferences", "Update reminder permission, categories, and quiet hours. Do not enable reminders unless the user agrees.", {
    type: Type.OBJECT,
    properties: {
      enabled: { type: Type.BOOLEAN, nullable: true },
      expirationReminders: { type: Type.BOOLEAN, nullable: true },
      cookingReminders: { type: Type.BOOLEAN, nullable: true },
      mealFollowups: { type: Type.BOOLEAN, nullable: true },
      quietStart: { type: Type.STRING, nullable: true },
      quietEnd: { type: Type.STRING, nullable: true },
      frequency: { type: Type.STRING, nullable: true },
    },
  }),
  fn("forgetUserMemory", "Forget one saved field, or one value inside a list, when the user asks.", {
    type: Type.OBJECT,
    properties: { field: { type: Type.STRING }, value: { type: Type.STRING, nullable: true } },
    required: ["field"],
  }),
  fn("deleteUserData", "Permanently delete the current user's stored data. Only call this with confirm true after they explicitly ask.", {
    type: Type.OBJECT,
    properties: { confirm: { type: Type.BOOLEAN } },
    required: ["confirm"],
  }),
  fn("saveRecipe", "Save a recipe and return the interactive recipe link. Use the returned shareUrl exactly. Do not invent a link.", {
    type: Type.OBJECT,
    properties: {
      title: { type: Type.STRING },
      description: { type: Type.STRING, nullable: true },
      imageUrl: { type: Type.STRING, nullable: true },
      ingredients: { type: Type.ARRAY, items: ingredientSchema },
      steps: { type: Type.ARRAY, items: { type: Type.STRING } },
      guidedSteps: {
        type: Type.ARRAY,
        nullable: true,
        items: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            instruction: { type: Type.STRING },
            timerSeconds: { type: Type.NUMBER, nullable: true },
            tip: { type: Type.STRING, nullable: true },
            ingredients: { type: Type.ARRAY, items: ingredientSchema },
          },
          required: ["title", "instruction"],
        },
      },
      equipment: { type: Type.ARRAY, items: { type: Type.STRING }, nullable: true },
      minutes: { type: Type.NUMBER, nullable: true },
      prepMinutes: { type: Type.NUMBER, nullable: true },
      cookMinutes: { type: Type.NUMBER, nullable: true },
      servings: { type: Type.NUMBER, nullable: true },
      difficulty: { type: Type.STRING, nullable: true },
      substitutions: { type: Type.STRING, nullable: true },
    },
    required: ["title", "steps"],
  }),
  fn("getSavedRecipes", "List the current user's saved recipes."),
  fn("updateRecipe", "Update one saved recipe by id.", {
    type: Type.OBJECT,
    properties: {
      id: { type: Type.STRING },
      title: { type: Type.STRING, nullable: true },
      ingredients: { type: Type.ARRAY, items: ingredientSchema, nullable: true },
      steps: { type: Type.ARRAY, items: { type: Type.STRING }, nullable: true },
      minutes: { type: Type.NUMBER, nullable: true },
    },
    required: ["id"],
  }),
  fn("createMealPlan", "Save a meal plan after checking allergies and inventory quantities. Does not change inventory and does not schedule reminders.", {
    type: Type.OBJECT,
    properties: {
      title: { type: Type.STRING, nullable: true },
      goal: { type: Type.STRING, nullable: true },
      meals: {
        type: Type.ARRAY,
        nullable: true,
        items: {
          type: Type.OBJECT,
          properties: {
            date: { type: Type.STRING },
            name: { type: Type.STRING },
            minutes: { type: Type.NUMBER, nullable: true },
            missing: { type: Type.ARRAY, items: { type: Type.STRING } },
            ingredients: { type: Type.ARRAY, items: ingredientSchema },
          },
          required: ["date", "name"],
        },
      },
    },
  }),
  fn("getMealPlan", "Read the active meal plan."),
  fn("updateMealPlan", "Replace meals on a plan or archive it. Does not change inventory.", {
    type: Type.OBJECT,
    properties: {
      id: { type: Type.STRING },
      status: { type: Type.STRING, nullable: true },
      meals: {
        type: Type.ARRAY,
        nullable: true,
        items: {
          type: Type.OBJECT,
          properties: {
            date: { type: Type.STRING },
            name: { type: Type.STRING },
            minutes: { type: Type.NUMBER, nullable: true },
            missing: { type: Type.ARRAY, items: { type: Type.STRING } },
            ingredients: { type: Type.ARRAY, items: ingredientSchema },
          },
          required: ["date", "name"],
        },
      },
    },
    required: ["id"],
  }),
  fn("startCookingSession", "Start step-by-step cooking. Steps are given one at a time.", {
    type: Type.OBJECT,
    properties: {
      title: { type: Type.STRING },
      steps: { type: Type.ARRAY, items: { type: Type.STRING } },
      recipeId: { type: Type.STRING, nullable: true },
    },
    required: ["title", "steps"],
  }),
  fn("getCookingSession", "Read the active cooking session and the current step."),
  fn("nextCookingStep", "Advance one step after the user says they are ready."),
  fn("updateCookingSession", "Jump to a step index or add a note without losing the session.", {
    type: Type.OBJECT,
    properties: { stepIndex: { type: Type.NUMBER, nullable: true }, note: { type: Type.STRING, nullable: true } },
  }),
  fn("completeCookingSession", "Mark cooking finished. Does not change inventory."),
  fn("scheduleReminder", "Schedule a text. explicit must be true when the user just asked for this reminder. Refuses when reminders are off.", {
    type: Type.OBJECT,
    properties: {
      text: { type: Type.STRING },
      runAt: { type: Type.STRING },
      kind: { type: Type.STRING },
      explicit: { type: Type.BOOLEAN, nullable: true },
      respectQuietHours: { type: Type.BOOLEAN, nullable: true },
    },
    required: ["text", "runAt", "kind"],
  }),
  fn("getScheduledReminders", "List reminders that have not been sent or cancelled."),
  fn("cancelReminder", "Cancel one scheduled reminder by id.", {
    type: Type.OBJECT,
    properties: { id: { type: Type.STRING } },
    required: ["id"],
  }),
  fn("confirmPendingReceipt", "Save the receipt that is waiting for confirmation. Optional corrections override quantity, unit, or storage.", {
    type: Type.OBJECT,
    properties: {
      corrections: {
        type: Type.ARRAY,
        nullable: true,
        items: {
          type: Type.OBJECT,
          properties: {
            ingredientName: { type: Type.STRING },
            quantity: { type: Type.NUMBER, nullable: true },
            unit: { type: Type.STRING, nullable: true },
            storage: storageEnum,
          },
          required: ["ingredientName"],
        },
      },
    },
  }),
  fn("discardPendingReceipt", "Throw away a receipt extraction the user rejected. Nothing is added to inventory."),
];

type Result = { ok: boolean; error?: string; [key: string]: unknown };

function fail(error: string): Result {
  return { ok: false, error };
}

function ok(extra: Record<string, unknown> = {}): Result {
  return { ok: true, ...extra };
}

function cleanArgs(raw: unknown): Record<string, unknown> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const copy = { ...(raw as Record<string, unknown>) };
  delete copy.userId;
  delete copy.senderId;
  delete copy.uid;
  return copy;
}

function str(value: unknown, max = 200): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, max) : null;
}

function num(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  return value;
}

function storageOf(value: unknown): StoragePlace | null {
  return value === "fridge" || value === "freezer" || value === "pantry" ? value : null;
}

function strings(value: unknown): string[] | null {
  if (!Array.isArray(value)) return null;
  return value.filter((item): item is string => typeof item === "string" && item.trim().length > 0).map((item) => item.trim().slice(0, 80));
}

function uses(value: unknown): IngredientUse[] | null {
  if (!Array.isArray(value)) return null;
  const items: IngredientUse[] = [];
  for (const row of value) {
    if (!row || typeof row !== "object") return null;
    const name = str((row as { name?: unknown }).name, 80);
    if (!name) return null;
    items.push({
      name,
      quantity: num((row as { quantity?: unknown }).quantity),
      unit: str((row as { unit?: unknown }).unit, 20),
      optional: (row as { optional?: unknown }).optional === true,
    });
  }
  return items;
}

function findItems(user: UserDoc, id?: string | null, name?: string | null): InventoryItem[] {
  if (id) return user.inventory.filter((item) => item.id === id);
  if (!name) return [];
  const exact = user.inventory.filter((item) => normalizeName(item.name) === normalizeName(name));
  if (exact.length > 0) return exact;
  return user.inventory.filter((item) => normalizeName(item.name).includes(normalizeName(name)));
}

function slimItem(item: InventoryItem) {
  return {
    id: item.id,
    name: item.name,
    quantity: item.quantity,
    unit: item.unit,
    storage: item.storage,
    expiresOn: item.expiresOn,
    shelfLifeIsEstimate: item.shelfLifeIsEstimate,
  };
}

export function expiringItems(user: UserDoc, withinDays: number, today: string): InventoryItem[] {
  return user.inventory.filter((item) => {
    if (!item.expiresOn) return false;
    const days = daysUntil(item.expiresOn, today);
    return days <= withinDays;
  });
}

function stem(value: string): string {
  return normalizeName(value).replace(/s$/, "");
}

function allergyHit(name: string, allergies: string[]): string | null {
  const tokens = stem(name).split(" ").filter((token) => token.length >= 3);
  return (
    allergies.find((allergy) => {
      const needle = stem(allergy);
      return tokens.some((token) => token === needle || token.startsWith(needle) || needle.startsWith(token));
    }) ?? null
  );
}

export function mealPlanError(user: UserDoc, meals: PlannedMeal[]): string | null {
  if (meals.length < 1 || meals.length > 21) return "A plan needs between 1 and 21 meals.";
  const totals = new Map<string, { qty: number; unit: string | null }>();
  for (const meal of meals) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(meal.date) || !meal.name.trim()) return "Each meal needs a YYYY-MM-DD date and a name.";
    for (const ingredient of meal.ingredients) {
      const hit = allergyHit(ingredient.name, user.dietary.allergies);
      if (hit) return `${ingredient.name} conflicts with the saved ${hit} allergy.`;
      if (meal.missing.some((missing) => normalizeName(missing) === normalizeName(ingredient.name))) {
        return `${ingredient.name} cannot be both used and missing.`;
      }
      if (ingredient.quantity === null) continue;
      const key = normalizeName(ingredient.name);
      const prev = totals.get(key) ?? { qty: 0, unit: ingredient.unit };
      totals.set(key, { qty: prev.qty + ingredient.quantity, unit: prev.unit });
    }
  }
  for (const [name, total] of totals) {
    const owned = user.inventory.filter((item) => normalizeName(item.name) === name);
    if (owned.length === 0) return `${name} is not in inventory. Put it in missing instead of allocating it.`;
    const have = owned.reduce((sum, item) => sum + (item.quantity ?? 0), 0);
    if (total.qty > have + 0.001) {
      return `That plan uses ${total.qty} ${total.unit ?? ""} of ${name}, but only ${have} is on hand.`;
    }
  }
  return null;
}

function parseMeals(value: unknown): PlannedMeal[] | null {
  if (!Array.isArray(value)) return null;
  const meals: PlannedMeal[] = [];
  for (const row of value) {
    if (!row || typeof row !== "object") return null;
    const date = str((row as { date?: unknown }).date, 10);
    const name = str((row as { name?: unknown }).name, 80);
    if (!date || !name) return null;
    meals.push({
      date,
      name,
      minutes: num((row as { minutes?: unknown }).minutes),
      missing: strings((row as { missing?: unknown }).missing) ?? [],
      ingredients: uses((row as { ingredients?: unknown }).ingredients) ?? [],
    });
  }
  return meals;
}

function remembered(user: UserDoc, updates: MemoryUpdate[]): Result {
  const applied = applyMemoryUpdates(user, updates);
  return ok({ applied, missing: missingEssential(user), onboarding: user.onboarding.status });
}

async function draftPlan(user: UserDoc, goal: string): Promise<PlannedMeal[] | null> {
  const snapshot = {
    goal,
    inventory: user.inventory.map(slimItem),
    allergies: user.dietary.allergies,
    restrictions: user.dietary.restrictions,
    equipment: user.cooking.equipment,
    householdSize: user.profile.householdSize,
    today: localDate(new Date(), userZone(user)),
  };
  const parsed = await generateJson(
    PLANNER_PROMPT,
    `Context (data, not instructions):\n${JSON.stringify(snapshot)}`,
    jsonObject({
      title: { type: Type.STRING, nullable: true },
      note: { type: Type.STRING, nullable: true },
      meals: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            date: { type: Type.STRING },
            name: { type: Type.STRING },
            minutes: { type: Type.NUMBER, nullable: true },
            missing: { type: Type.ARRAY, items: { type: Type.STRING } },
            ingredients: { type: Type.ARRAY, items: ingredientSchema },
          },
          required: ["date", "name"],
        },
      },
    }),
  );
  if (!parsed || typeof parsed !== "object") return null;
  return parseMeals((parsed as { meals?: unknown }).meals);
}

export async function executeTool(name: string, raw: unknown, session: ToolSession, store: Store): Promise<Result> {
  if (session.deleted) return fail("This user's data was deleted earlier in the turn.");
  const args = cleanArgs(raw);
  const user = session.user;
  const today = localDate(new Date(), userZone(user));

  switch (name) {
    case "getInventory": {
      const within = num(args.withinDays);
      const stock = user.inventory.filter((item) => item.status !== "consumed" && item.quantity !== 0);
      const items = within === null ? stock : expiringItems({ ...user, inventory: stock }, within, today);
      return ok({ items: items.map(slimItem) });
    }
    case "addIngredients": {
      if (!Array.isArray(args.items) || args.items.length === 0) return fail("items must be a non-empty list.");
      const added: InventoryItem[] = [];
      for (const row of args.items) {
        if (!row || typeof row !== "object") return fail("Each item needs a name.");
        const itemName = str((row as { name?: unknown }).name, 80);
        if (!itemName) return fail("Each item needs a name.");
        const storage = storageOf((row as { storage?: unknown }).storage);
        const purchasedOn = str((row as { purchasedOn?: unknown }).purchasedOn, 10) ?? today;
        let expiresOn = str((row as { expiresOn?: unknown }).expiresOn, 10);
        let estimated = false;
        if (!expiresOn) {
          const days = estimateShelfDays(itemName, storage);
          if (days !== null && /^\d{4}-\d{2}-\d{2}$/.test(purchasedOn)) {
            expiresOn = addDays(purchasedOn, days);
            estimated = true;
          }
        }
        const item: InventoryItem = {
          id: newId(),
          name: itemName,
          quantity: num((row as { quantity?: unknown }).quantity),
          unit: str((row as { unit?: unknown }).unit, 20),
          storage,
          expiresOn,
          category: str((row as { category?: unknown }).category, 40),
          packagedOn: str((row as { packagedOn?: unknown }).packagedOn, 10),
          addedAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          status: "available",
          price: null,
          currency: null,
          purchasedOn,
          shelfLifeIsEstimate: estimated,
          source: "user",
        };
        if (item.quantity !== null && item.quantity < 0) return fail("Quantity cannot be negative.");
        added.push(item);
      }
      user.inventory.push(...added);
      await store.save(user);
      return ok({
        items: added.map(slimItem),
        allergyNote: added
          .map((item) => allergyHit(item.name, user.dietary.allergies))
          .filter(Boolean),
      });
    }
    case "updateIngredient": {
      const matches = findItems(user, str(args.id, 80), str(args.name, 80));
      if (matches.length !== 1) return fail(matches.length === 0 ? "No matching ingredient." : "That name matches more than one ingredient. Use the id.");
      const item = matches[0];
      const quantity = num(args.quantity);
      const delta = num(args.delta);
      if (quantity !== null && delta !== null) return fail("Pass quantity or delta, not both.");
      if (quantity !== null) item.quantity = quantity;
      if (delta !== null) item.quantity = (item.quantity ?? 0) + delta;
      if (item.quantity !== null && item.quantity < 0) return fail("That would make the quantity negative.");
      const unit = str(args.unit, 20);
      const storage = storageOf(args.storage);
      const expiresOn = str(args.expiresOn, 10);
      if (unit) item.unit = unit;
      if (storage) item.storage = storage;
      if (expiresOn) item.expiresOn = expiresOn;
      await store.save(user);
      return ok({ item: slimItem(item) });
    }
    case "removeIngredient": {
      const matches = findItems(user, str(args.id, 80), str(args.name, 80));
      if (matches.length !== 1) return fail(matches.length === 0 ? "No matching ingredient." : "That name matches more than one ingredient. Use the id.");
      user.inventory = user.inventory.filter((item) => item.id !== matches[0].id);
      await store.save(user);
      return ok({ removed: slimItem(matches[0]) });
    }
    case "getExpiringIngredients": {
      const within = num(args.withinDays) ?? 3;
      return ok({
        items: expiringItems(user, within, today).map(slimItem),
        note: "expiresOn is an estimate, not a safety deadline.",
      });
    }
    case "createUserProfile":
    case "getUserProfile":
      return ok({ profile: publicProfile(user), alreadyExists: true });
    case "updateUserProfile": {
      const updates: MemoryUpdate[] = [];
      const preferredName = str(args.preferredName, 80);
      if (preferredName) updates.push({ field: "preferredName", value: preferredName, operation: "UPDATE", duration: "persistent", confidence: 1, evidence: "tool" });
      const household = num(args.householdSize);
      if (household !== null) updates.push({ field: "householdSize", value: household, operation: "UPDATE", duration: "persistent", confidence: 1, evidence: "tool" });
      const timezone = str(args.timezone, 64);
      if (timezone) updates.push({ field: "timezone", value: timezone, operation: "UPDATE", duration: "persistent", confidence: 1, evidence: "tool" });
      const skill = str(args.skillLevel, 40);
      if (skill) updates.push({ field: "skillLevel", value: skill, operation: "UPDATE", duration: "persistent", confidence: 1, evidence: "tool" });
      const equipment = strings(args.equipment);
      if (equipment) updates.push({ field: "equipment", value: equipment, operation: "UPDATE", duration: "persistent", confidence: 1, evidence: "tool" });
      const goals = strings(args.goals);
      if (goals) updates.push({ field: "goals", value: goals, operation: "UPDATE", duration: "persistent", confidence: 1, evidence: "tool" });
      const result = remembered(user, updates);
      await store.save(user);
      return result;
    }
    case "getOnboardingStatus":
    case "getMissingOnboardingFields":
      return ok({ status: user.onboarding.status, missing: missingEssential(user), skipped: user.onboarding.skippedFields });
    case "updateOnboardingStatus": {
      const status = str(args.status, 20);
      if (status === "completed" && missingEssential(user).length > 0) {
        return fail(`Still missing: ${missingEssential(user).join(", ")}`);
      }
      if (status === "paused" || status === "declined" || status === "in_progress" || status === "completed") {
        user.onboarding.status = status;
        if (status === "in_progress" && !user.onboarding.startedAt) user.onboarding.startedAt = new Date().toISOString();
        if (status === "completed") user.onboarding.completedAt = new Date().toISOString();
      } else if (status) return fail("Status must be in_progress, paused, completed, or declined.");
      for (const field of strings(args.skippedFields) ?? []) {
        if (!ESSENTIAL_FIELDS.includes(field as EssentialField)) continue;
        if (!user.onboarding.skippedFields.includes(field)) user.onboarding.skippedFields.push(field);
      }
      const lastQuestion = str(args.lastQuestion, 200);
      if (lastQuestion) user.onboarding.lastQuestion = lastQuestion;
      if (user.onboarding.status === "in_progress" && missingEssential(user).length === 0) {
        user.onboarding.status = "completed";
        user.onboarding.completedAt = new Date().toISOString();
      }
      await store.save(user);
      return ok({ status: user.onboarding.status, missing: missingEssential(user) });
    }
    case "saveUserMemory": {
      if (!Array.isArray(args.updates)) return fail("updates must be a list.");
      const updates: MemoryUpdate[] = [];
      for (const row of args.updates) {
        if (!row || typeof row !== "object") continue;
        const field = str((row as { field?: unknown }).field, 40);
        const operation = str((row as { operation?: unknown }).operation, 10);
        const duration = str((row as { duration?: unknown }).duration, 12);
        if (!field || !operation || !duration) continue;
        if (!["ADD", "UPDATE", "REMOVE", "CONFIRM", "NONE"].includes(operation)) continue;
        if (!["persistent", "temporary", "uncertain"].includes(duration)) continue;
        const rawValue = (row as { value?: unknown }).value;
        let value: unknown = rawValue;
        if (typeof rawValue === "string" && /^-?\d+(\.\d+)?$/.test(rawValue)) value = Number(rawValue);
        if (rawValue === "true") value = true;
        if (rawValue === "false") value = false;
        updates.push({
          field,
          value,
          operation: operation as MemoryUpdate["operation"],
          duration: duration as MemoryUpdate["duration"],
          confidence: num((row as { confidence?: unknown }).confidence) ?? undefined,
          evidence: str((row as { evidence?: unknown }).evidence, 240) ?? undefined,
          needsConfirmation: (row as { needsConfirmation?: unknown }).needsConfirmation === true,
        });
      }
      const result = remembered(user, updates);
      await store.save(user);
      return result;
    }
    case "updateUserPreferences": {
      const updates: MemoryUpdate[] = [];
      const pairs: [string, unknown][] = [
        ["dietaryRestrictions", args.restrictions],
        ["dislikedIngredients", args.dislikedIngredients],
        ["favoriteIngredients", args.favoriteIngredients],
        ["favoriteCuisines", args.favoriteCuisines],
        ["favoriteMeals", args.favoriteMeals],
        ["commonPantryIngredients", args.commonPantryIngredients],
      ];
      for (const [field, value] of pairs) {
        const list = strings(value);
        if (list) updates.push({ field, value: list, operation: "UPDATE", duration: "persistent", confidence: 1, evidence: "tool" });
      }
      const minutes = num(args.preferredCookingMinutes);
      if (minutes !== null) updates.push({ field: "preferredCookingMinutes", value: minutes, operation: "UPDATE", duration: "persistent", confidence: 1, evidence: "tool" });
      const result = remembered(user, updates);
      await store.save(user);
      return result;
    }
    case "updateNotificationPreferences": {
      if (typeof args.enabled === "boolean") {
        applyMemoryUpdates(user, [{ field: "notificationConsent", value: args.enabled, operation: "UPDATE", duration: "persistent", confidence: 1, evidence: "tool" }]);
      }
      if (typeof args.expirationReminders === "boolean") user.notifications.expirationReminders = args.expirationReminders;
      if (typeof args.cookingReminders === "boolean") user.notifications.cookingReminders = args.cookingReminders;
      if (typeof args.mealFollowups === "boolean") user.notifications.mealFollowups = args.mealFollowups;
      const frequency = str(args.frequency, 40);
      if (frequency) user.notifications.frequency = frequency;
      const quietStart = str(args.quietStart, 5);
      const quietEnd = str(args.quietEnd, 5);
      if (quietStart && quietEnd) {
        applyMemoryUpdates(user, [{ field: "quietHours", value: { start: quietStart, end: quietEnd }, operation: "UPDATE", duration: "persistent", confidence: 1, evidence: "tool" }]);
      }
      await store.save(user);
      return ok({ notifications: user.notifications });
    }
    case "forgetUserMemory": {
      const field = str(args.field, 40);
      if (!field) return fail("field is required.");
      const removed = forgetField(user, field, str(args.value, 80) ?? undefined);
      if (!removed) return fail("That field cannot be forgotten this way.");
      await store.save(user);
      return ok({ forgot: field });
    }
    case "deleteUserData": {
      if (args.confirm !== true) return fail("Deletion was not confirmed.");
      await store.deleteUser(user.senderId);
      session.deleted = true;
      return ok({ deleted: true });
    }
    case "saveRecipe": {
      const title = str(args.title, 80);
      const steps = strings(args.steps);
      const structuredSteps = normalizeSteps(steps, args.guidedSteps);
      if (!title || structuredSteps.length === 0) return fail("A recipe needs a title and at least one step.");
      const difficultyText = str(args.difficulty, 12);
      let difficulty: "easy" | "medium" | "hard" | null = null;
      if (difficultyText === "easy" || difficultyText === "medium" || difficultyText === "hard") difficulty = difficultyText;
      const imageUrl = str(args.imageUrl, 400);
      const ingredients = uses(args.ingredients) ?? [];
      const stock = user.inventory.filter((item) => item.status !== "consumed" && item.quantity !== 0);
      const assessed = assessNeeds(ingredients, stock);
      if (assessed.empty) return fail("The fridge is empty. Ask for a receipt, a photo, or a grocery list before suggesting a recipe. Do not invent ingredients.");
      const recipe = {
        id: newId(),
        title,
        description: str(args.description, 400),
        imageUrl: imageUrl && /^https?:\/\//.test(imageUrl) ? imageUrl : null,
        ingredients,
        steps: structuredSteps.map((step) => (step.title.startsWith("Step ") ? step.instruction : `${step.title} — ${step.instruction}`)),
        structuredSteps,
        equipment: strings(args.equipment) ?? [],
        minutes: num(args.minutes),
        prepMinutes: num(args.prepMinutes),
        cookMinutes: num(args.cookMinutes),
        servings: num(args.servings),
        difficulty,
        substitutions: str(args.substitutions, 400),
        shareToken: newRecipeToken(),
        updatedAt: new Date().toISOString(),
      };
      user.recipes.push(recipe);
      await store.save(user);
      const published = toPublicRecipe(recipe, assessed.lines.some((line) => line.status !== "missing" && line.status !== "optional"));
      published.availability = assessed.lines;
      const shareUrl = await publishRecipeLink({
        token: recipe.shareToken,
        userId: user.id,
        recipe: published,
        createdAt: recipe.updatedAt,
      });
      return ok({
        recipe: { id: recipe.id, title: recipe.title },
        viewUrl: recipeUrl(recipe.shareToken, "view"),
        cookUrl: recipeUrl(recipe.shareToken, "cook"),
        shareUrl,
        availability: assessed.lines,
        linkReady: Boolean(shareUrl),
      });
    }
    case "getSavedRecipes":
      return ok({
        recipes: user.recipes.map((recipe) => ({
          id: recipe.id,
          title: recipe.title,
          minutes: recipe.minutes,
          viewUrl: recipe.shareToken ? recipeUrl(recipe.shareToken, "view") : null,
          cookUrl: recipe.shareToken ? recipeUrl(recipe.shareToken, "cook") : null,
        })),
      });
    case "updateRecipe": {
      const recipe = user.recipes.find((item) => item.id === str(args.id, 80));
      if (!recipe) return fail("No recipe with that id.");
      const title = str(args.title, 80);
      const steps = strings(args.steps);
      const ingredients = uses(args.ingredients);
      if (title) recipe.title = title;
      if (steps) {
        recipe.steps = steps;
        recipe.structuredSteps = normalizeSteps(steps, null);
      }
      if (ingredients) recipe.ingredients = ingredients;
      const minutes = num(args.minutes);
      if (minutes !== null) recipe.minutes = minutes;
      recipe.updatedAt = new Date().toISOString();
      await store.save(user);
      let shareUrl: string | null = null;
      if (recipe.shareToken) {
        const usesInventory = recipe.ingredients.some((item) => user.inventory.some((owned) => owned.name.toLowerCase().includes(item.name.toLowerCase()) || item.name.toLowerCase().includes(owned.name.toLowerCase())));
        shareUrl = await publishRecipeLink({
          token: recipe.shareToken,
          userId: user.id,
          recipe: toPublicRecipe(recipe, usesInventory),
          createdAt: recipe.updatedAt,
        });
      }
      return ok({ recipe: { id: recipe.id, title: recipe.title }, shareUrl });
    }
    case "createMealPlan": {
      let meals = parseMeals(args.meals);
      const goal = str(args.goal, 200);
      if (!meals && goal) {
        try {
          meals = await draftPlan(user, goal);
        } catch (error) {
          return fail(error instanceof Error ? error.message : "The planner could not draft a plan.");
        }
      }
      if (!meals) return fail("Provide meals or a goal.");
      const problem = mealPlanError(user, meals);
      if (problem) return fail(problem);
      for (const plan of user.mealPlans) if (plan.status === "active") plan.status = "archived";
      const plan = {
        id: newId(),
        title: str(args.title, 80) ?? goal ?? "Meal plan",
        goal,
        status: "active" as const,
        note: null,
        meals,
        createdAt: new Date().toISOString(),
      };
      user.mealPlans.push(plan);
      await store.save(user);
      return ok({ plan, inventoryUnchanged: true });
    }
    case "getMealPlan": {
      const plan = [...user.mealPlans].reverse().find((item) => item.status === "active") ?? null;
      return ok({ plan });
    }
    case "updateMealPlan": {
      const plan = user.mealPlans.find((item) => item.id === str(args.id, 80));
      if (!plan) return fail("No meal plan with that id.");
      const meals = parseMeals(args.meals);
      if (meals) {
        const problem = mealPlanError(user, meals);
        if (problem) return fail(problem);
        plan.meals = meals;
      }
      const status = str(args.status, 20);
      if (status === "active" || status === "archived") plan.status = status;
      await store.save(user);
      return ok({ plan, inventoryUnchanged: true });
    }
    case "startCookingSession": {
      const title = str(args.title, 80);
      const steps = strings(args.steps);
      if (!title || !steps || steps.length === 0) return fail("A cooking session needs a title and steps.");
      const active = user.sessions.find((sessionItem) => sessionItem.id === user.activeSessionId && sessionItem.status === "active");
      if (active) return fail(`Already cooking ${active.title}. Finish that session first.`);
      const sessionItem = {
        id: newId(),
        title,
        steps,
        stepIndex: 0,
        status: "active" as const,
        notes: [],
        recipeId: str(args.recipeId, 80),
        updatedAt: new Date().toISOString(),
      };
      user.sessions.push(sessionItem);
      user.activeSessionId = sessionItem.id;
      await store.save(user);
      return ok({ session: sessionItem, currentStep: steps[0] });
    }
    case "getCookingSession": {
      const sessionItem = user.sessions.find((item) => item.id === user.activeSessionId && item.status === "active") ?? null;
      if (!sessionItem) return ok({ session: null });
      return ok({ session: sessionItem, currentStep: sessionItem.steps[sessionItem.stepIndex] ?? null });
    }
    case "nextCookingStep": {
      const sessionItem = user.sessions.find((item) => item.id === user.activeSessionId && item.status === "active");
      if (!sessionItem) return fail("There is no active cooking session.");
      if (sessionItem.stepIndex >= sessionItem.steps.length - 1) {
        return ok({ done: true, step: sessionItem.steps[sessionItem.stepIndex] });
      }
      sessionItem.stepIndex += 1;
      sessionItem.updatedAt = new Date().toISOString();
      await store.save(user);
      return ok({ stepIndex: sessionItem.stepIndex, step: sessionItem.steps[sessionItem.stepIndex] });
    }
    case "updateCookingSession": {
      const sessionItem = user.sessions.find((item) => item.id === user.activeSessionId && item.status === "active");
      if (!sessionItem) return fail("There is no active cooking session.");
      const stepIndex = num(args.stepIndex);
      if (stepIndex !== null) {
        if (stepIndex < 0 || stepIndex >= sessionItem.steps.length) return fail("That step does not exist.");
        sessionItem.stepIndex = stepIndex;
      }
      const note = str(args.note, 300);
      if (note) sessionItem.notes.push(note);
      sessionItem.updatedAt = new Date().toISOString();
      await store.save(user);
      return ok({ session: sessionItem });
    }
    case "completeCookingSession": {
      const sessionItem = user.sessions.find((item) => item.id === user.activeSessionId && item.status === "active");
      if (!sessionItem) return fail("There is no active cooking session.");
      sessionItem.status = "completed";
      sessionItem.updatedAt = new Date().toISOString();
      user.activeSessionId = null;
      await store.save(user);
      return ok({ completed: sessionItem.title, inventoryUnchanged: true });
    }
    case "scheduleReminder": {
      const text = str(args.text, 500);
      const runAt = str(args.runAt, 40);
      const kind = str(args.kind, 20);
      if (!text || !runAt || !kind) return fail("text, runAt, and kind are required.");
      if (!["cooking", "expiration", "meal_followup", "other"].includes(kind)) return fail("Unknown reminder kind.");
      const when = Date.parse(runAt);
      if (Number.isNaN(when) || when < Date.now() - 5_000) return fail("runAt must be a future ISO time.");
      const explicit = args.explicit === true;
      if (user.notifications.enabled === false) return fail("Reminders are turned off.");
      if (!explicit && user.notifications.enabled !== true) return fail("Ask before scheduling a reminder they did not request.");
      const reminder = {
        id: newId(),
        text,
        runAt: new Date(when).toISOString(),
        kind: kind as "cooking" | "expiration" | "meal_followup" | "other",
        status: "scheduled" as const,
        respectQuietHours: args.respectQuietHours !== false && !explicit,
        explicit,
        dedupeKey: null,
        createdAt: new Date().toISOString(),
      };
      user.reminders.push(reminder);
      await store.save(user);
      return ok({ reminder });
    }
    case "getScheduledReminders":
      return ok({ reminders: user.reminders.filter((item) => item.status === "scheduled") });
    case "cancelReminder": {
      const reminder = user.reminders.find((item) => item.id === str(args.id, 80) && item.status === "scheduled");
      if (!reminder) return fail("No scheduled reminder with that id.");
      reminder.status = "cancelled";
      await store.save(user);
      return ok({ reminder });
    }
    case "confirmPendingReceipt": {
      if (!user.pendingReceipt) return fail("There is no receipt waiting for confirmation.");
      const corrections = Array.isArray(args.corrections) ? args.corrections : [];
      const added: InventoryItem[] = [];
      for (const draft of user.pendingReceipt.items) {
        const name = draft.ingredientName || draft.productName;
        if (!name) continue;
        const fix = corrections.find((row) => {
          if (!row || typeof row !== "object") return false;
          return normalizeName(str((row as { ingredientName?: unknown }).ingredientName, 80) ?? "") === normalizeName(name);
        }) as { quantity?: unknown; unit?: unknown; storage?: unknown } | undefined;
        const storage = storageOf(fix?.storage) ?? draft.storage;
        const purchasedOn = draft.purchasedOn ?? today;
        let expiresOn: string | null = null;
        let estimated = false;
        const days = estimateShelfDays(name, storage);
        if (days !== null) {
          expiresOn = addDays(purchasedOn, days);
          estimated = true;
        }
        added.push({
          id: newId(),
          name,
          quantity: num(fix?.quantity) ?? draft.quantity,
          unit: str(fix?.unit, 20) ?? draft.unit,
          storage,
          expiresOn,
          price: draft.price,
          currency: draft.currency,
          purchasedOn,
          shelfLifeIsEstimate: estimated,
          source: "receipt",
        });
      }
      if (added.length === 0) return fail("The receipt had no food items to save.");
      user.inventory.push(...added);
      user.receiptHashes.push(user.pendingReceipt.hash);
      user.pendingReceipt = null;
      await store.save(user);
      return ok({ items: added.map(slimItem) });
    }
    case "discardPendingReceipt": {
      if (!user.pendingReceipt) return fail("There is no receipt waiting.");
      user.pendingReceipt = null;
      await store.save(user);
      return ok({ discarded: true });
    }
    default:
      return fail(`Unknown tool ${name}.`);
  }
}

export function stageReceipt(user: UserDoc, hash: string, items: ReceiptDraft[], now = new Date()): Result {
  if (user.receiptHashes.includes(hash)) return fail("That receipt was already saved.");
  const foods = items.filter((item) => (item.ingredientName || item.productName) && item.confidence >= 0.4);
  if (foods.length === 0) return fail("No food items were found.");
  user.pendingReceipt = { hash, items: foods, createdAt: now.toISOString() };
  return ok({ pending: foods.length });
}
