import { Type } from "@google/genai";
import { applyMemoryUpdates, publicProfile, type MemoryUpdate, type UserDoc } from "./domain";
import { generateJson, jsonObject } from "./gemini";
import { MEMORY_PROMPT } from "./prompts/memory";
import type { Store } from "./store";

const LIST_FIELDS = new Set([
  "allergies",
  "dietaryRestrictions",
  "dislikedIngredients",
  "favoriteIngredients",
  "favoriteCuisines",
  "favoriteMeals",
  "equipment",
  "commonPantryIngredients",
  "goals",
]);

function coerce(update: MemoryUpdate): MemoryUpdate {
  if (typeof update.value !== "string") return update;
  const text = update.value.trim();
  if (update.field === "householdSize" || update.field === "preferredCookingMinutes" || update.field === "weeklyGroceryBudget") {
    if (/^-?\d+(\.\d+)?$/.test(text)) return { ...update, value: Number(text) };
  }
  if (update.field === "notificationConsent") {
    if (text === "true") return { ...update, value: true };
    if (text === "false") return { ...update, value: false };
  }
  if (LIST_FIELDS.has(update.field)) {
    return { ...update, value: text.split(",").map((part) => part.trim()).filter(Boolean) };
  }
  return update;
}

function asUpdates(value: unknown): MemoryUpdate[] {
  if (!value || typeof value !== "object") return [];
  const rows = (value as { updates?: unknown }).updates;
  if (!Array.isArray(rows)) return [];
  const updates: MemoryUpdate[] = [];
  for (const row of rows) {
    if (!row || typeof row !== "object") continue;
    const field = typeof (row as { field?: unknown }).field === "string" ? (row as { field: string }).field : "";
    const operation = (row as { operation?: unknown }).operation;
    const duration = (row as { duration?: unknown }).duration;
    if (!field || typeof operation !== "string" || typeof duration !== "string") continue;
    if (!["ADD", "UPDATE", "REMOVE", "CONFIRM", "NONE"].includes(operation)) continue;
    if (!["persistent", "temporary", "uncertain"].includes(duration)) continue;
    updates.push(
      coerce({
        field,
        value: (row as { value?: unknown }).value,
        operation: operation as MemoryUpdate["operation"],
        duration: duration as MemoryUpdate["duration"],
        confidence: typeof (row as { confidence?: unknown }).confidence === "number" ? (row as { confidence: number }).confidence : 0,
        evidence: typeof (row as { evidence?: unknown }).evidence === "string" ? (row as { evidence: string }).evidence : undefined,
        needsConfirmation: (row as { needsConfirmation?: unknown }).needsConfirmation === true,
      }),
    );
  }
  return updates;
}

/** Reads the latest message for durable facts. Failures leave the profile unchanged. */
export async function rememberFromMessage(user: UserDoc, text: string, store: Store): Promise<void> {
  if (!text.trim() || user.memoryConsent.personalization === false) return;
  const parsed = await generateJson(
    MEMORY_PROMPT,
    JSON.stringify({
      profile: publicProfile(user),
      onboarding: user.onboarding,
      temporaryContext: user.temporaryContext,
      message: text,
    }),
    jsonObject({
      updates: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            field: { type: Type.STRING },
            value: { type: Type.STRING, nullable: true },
            operation: { type: Type.STRING },
            duration: { type: Type.STRING },
            confidence: { type: Type.NUMBER },
            evidence: { type: Type.STRING, nullable: true },
            needsConfirmation: { type: Type.BOOLEAN },
          },
          required: ["field", "operation", "duration"],
        },
      },
    }),
  );
  const applied = applyMemoryUpdates(user, asUpdates(parsed));
  if (applied.length > 0) await store.save(user);
}
