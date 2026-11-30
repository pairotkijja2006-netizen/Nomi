import { createHash, randomUUID } from "node:crypto";
import type { ProcessingState } from "./processing";

export const ESSENTIAL_FIELDS = [
  "preferredName",
  "householdSize",
  "allergies",
  "dietaryRestrictions",
  "skillLevel",
  "equipment",
  "goals",
  "notificationConsent",
] as const;

export type EssentialField = (typeof ESSENTIAL_FIELDS)[number];
export type OnboardingStatus = "not_started" | "in_progress" | "paused" | "completed" | "declined";
export type StoragePlace = "fridge" | "freezer" | "pantry";
export type MemoryOperation = "ADD" | "UPDATE" | "REMOVE" | "CONFIRM" | "NONE";
export type MemoryDuration = "persistent" | "temporary" | "uncertain";

export type IngredientUse = { name: string; quantity: number | null; unit: string | null; optional?: boolean };

export type InventoryItem = {
  id: string;
  name: string;
  quantity: number | null;
  unit: string | null;
  storage: StoragePlace | null;
  expiresOn: string | null;
  price: number | null;
  currency: string | null;
  purchasedOn: string | null;
  shelfLifeIsEstimate: boolean;
  source: "receipt" | "user";
  category?: string | null;
  packagedOn?: string | null;
  addedAt?: string;
  updatedAt?: string;
  status?: "available" | "consumed";
};

export type RecipeStep = {
  id: string;
  title: string;
  instruction: string;
  ingredients: IngredientUse[];
  timerSeconds: number | null;
  tip: string | null;
};

export type Recipe = {
  id: string;
  title: string;
  ingredients: IngredientUse[];
  steps: string[];
  minutes: number | null;
  servings: number | null;
  updatedAt: string;
  description?: string | null;
  imageUrl?: string | null;
  prepMinutes?: number | null;
  cookMinutes?: number | null;
  difficulty?: "easy" | "medium" | "hard" | null;
  equipment?: string[];
  structuredSteps?: RecipeStep[];
  shareToken?: string;
  substitutions?: string | null;
};

export type PlannedMeal = {
  date: string;
  name: string;
  ingredients: IngredientUse[];
  minutes: number | null;
  missing: string[];
};

export type MealPlan = {
  id: string;
  title: string;
  goal: string | null;
  status: "active" | "archived";
  note: string | null;
  meals: PlannedMeal[];
  createdAt: string;
};

export type CookingSession = {
  id: string;
  title: string;
  steps: string[];
  stepIndex: number;
  status: "active" | "completed";
  notes: string[];
  recipeId: string | null;
  updatedAt: string;
};

export type Reminder = {
  id: string;
  text: string;
  runAt: string;
  kind: "cooking" | "expiration" | "meal_followup" | "other";
  status: "scheduled" | "sent" | "cancelled" | "skipped";
  respectQuietHours: boolean;
  explicit: boolean;
  dedupeKey: string | null;
  createdAt: string;
};

export type ReceiptDraft = {
  productName: string | null;
  ingredientName: string | null;
  quantity: number | null;
  unit: string | null;
  price: number | null;
  currency: string | null;
  purchasedOn: string | null;
  category: string | null;
  storage: StoragePlace | null;
  needsConfirmation: boolean;
  confidence: number;
  estimatedShelfDays?: number | null;
  dateLabel?: string | null;
};

export type PendingReceipt = {
  hash: string;
  items: ReceiptDraft[];
  createdAt: string;
};

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
  at: string;
};

export type MemoryUpdate = {
  field: string;
  value?: unknown;
  operation: MemoryOperation;
  duration: MemoryDuration;
  confidence?: number;
  evidence?: string;
  needsConfirmation?: boolean;
};

export type UserDoc = {
  id: string;
  senderId: string;
  chatGuid: string | null;
  profile: { preferredName: string | null; householdSize: number | null; timezone: string | null };
  dietary: {
    allergies: string[];
    allergiesConfirmed: boolean;
    restrictions: string[];
    dislikedIngredients: string[];
    favoriteIngredients: string[];
    favoriteCuisines: string[];
    favoriteMeals: string[];
  };
  cooking: {
    skillLevel: string | null;
    equipment: string[];
    preferredCookingMinutes: number | null;
    commonPantryIngredients: string[];
  };
  lifestyle: {
    weeklyGroceryBudget: number | null;
    currency: string | null;
    shoppingFrequency: string | null;
    preferredMealTimes: Record<string, string>;
    occasionalServingSize: number | null;
  };
  goals: string[];
  notifications: {
    enabled: boolean | null;
    expirationReminders: boolean | null;
    cookingReminders: boolean | null;
    mealFollowups: boolean | null;
    quietHours: { start: string; end: string } | null;
    frequency: string | null;
  };
  onboarding: {
    status: OnboardingStatus;
    completedFields: string[];
    skippedFields: string[];
    pendingConfirmations: string[];
    questionId: string | null;
    lastQuestion: string | null;
    startedAt: string | null;
    completedAt: string | null;
  };
  memoryConsent: { personalization: boolean };
  conversationSummary: string;
  summaryThroughId: string | null;
  temporaryContext: string[];
  pendingReceipt: PendingReceipt | null;
  activeSessionId: string | null;
  lastExpirationCheckOn: string | null;
  messages: ChatMessage[];
  inventory: InventoryItem[];
  recipes: Recipe[];
  mealPlans: MealPlan[];
  sessions: CookingSession[];
  reminders: Reminder[];
  receiptHashes: string[];
  pendingRecipe: { templateId: string; missing: string[] } | null;
  cookNotice: { text: string } | null;
  processing: ProcessingState | null;
  createdAt: string;
  updatedAt: string;
};

const FRIDGE_DAYS: Record<string, number> = {
  spinach: 5,
  lettuce: 5,
  berries: 3,
  strawberry: 3,
  milk: 7,
  chicken: 2,
  beef: 3,
  pork: 3,
  fish: 1,
  salmon: 2,
  eggs: 21,
  yogurt: 14,
  tofu: 7,
  herbs: 7,
  banana: 5,
  bread: 5,
  leftovers: 3,
  rice: 4,
  pasta: 3,
};

export function userIdFor(senderId: string): string {
  return createHash("sha256").update(senderId).digest("hex");
}

/** Phone numbers stay E.164. Apple Account emails stay emails. Opaque ids stay hashed. */
export function canonicalId(senderId: string): string {
  const value = senderId.trim();
  if (value.includes("@")) return value.toLowerCase();
  const compact = value.replace(/[^\d+]/g, "");
  if (/^\+\d{8,15}$/.test(compact)) return compact;
  if (/^\d{10}$/.test(compact)) return `+1${compact}`;
  if (/^\d{11}$/.test(compact) && compact.startsWith("1")) return `+${compact}`;
  return userIdFor(value);
}

export function blankUser(senderId: string, now = new Date()): UserDoc {
  const at = now.toISOString();
  return {
    id: canonicalId(senderId),
    senderId,
    chatGuid: null,
    profile: { preferredName: null, householdSize: null, timezone: null },
    dietary: {
      allergies: [],
      allergiesConfirmed: false,
      restrictions: [],
      dislikedIngredients: [],
      favoriteIngredients: [],
      favoriteCuisines: [],
      favoriteMeals: [],
    },
    cooking: {
      skillLevel: null,
      equipment: [],
      preferredCookingMinutes: null,
      commonPantryIngredients: [],
    },
    lifestyle: {
      weeklyGroceryBudget: null,
      currency: null,
      shoppingFrequency: null,
      preferredMealTimes: {},
      occasionalServingSize: null,
    },
    goals: [],
    notifications: {
      enabled: null,
      expirationReminders: null,
      cookingReminders: null,
      mealFollowups: null,
      quietHours: null,
      frequency: null,
    },
    onboarding: {
      status: "not_started",
      completedFields: [],
      skippedFields: [],
      pendingConfirmations: [],
      questionId: null,
      lastQuestion: null,
      startedAt: null,
      completedAt: null,
    },
    memoryConsent: { personalization: true },
    conversationSummary: "",
    summaryThroughId: null,
    temporaryContext: [],
    pendingReceipt: null,
    activeSessionId: null,
    lastExpirationCheckOn: null,
    messages: [],
    inventory: [],
    recipes: [],
    mealPlans: [],
    sessions: [],
    reminders: [],
    receiptHashes: [],
    pendingRecipe: null,
    cookNotice: null,
    processing: null,
    createdAt: at,
    updatedAt: at,
  };
}

/** Fills fields added after a profile was first saved. */
export function ensureUser(user: UserDoc): UserDoc {
  user.lifestyle.occasionalServingSize ??= null;
  user.chatGuid ??= null;
  user.onboarding.questionId ??= null;
  user.onboarding.completedFields ??= [];
  user.onboarding.skippedFields ??= [];
  user.onboarding.pendingConfirmations ??= [];
  user.pendingRecipe ??= null;
  user.cookNotice ??= null;
  user.processing ??= null;
  return user;
}

export function missingEssential(user: UserDoc): EssentialField[] {
  return ESSENTIAL_FIELDS.filter(
    (field) =>
      !user.onboarding.completedFields.includes(field) && !user.onboarding.skippedFields.includes(field),
  );
}

export function localDate(now: Date, timeZone: string): string {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(now);
  } catch {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Vancouver",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(now);
  }
}

export function userZone(user: UserDoc): string {
  return user.profile.timezone || "America/Vancouver";
}

function clockMinutes(now: Date, timeZone: string): number {
  const hm = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(now);
  const [hour, minute] = hm.split(":").map((part) => Number(part));
  return hour * 60 + minute;
}

function parseClock(value: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour > 23 || minute > 59) return null;
  return hour * 60 + minute;
}

/** Quiet hours default to 10pm–8am when the user has not chosen a window. */
export function isQuietHour(now: Date, timeZone: string, quiet: { start: string; end: string } | null): boolean {
  const start = parseClock(quiet?.start ?? "22:00");
  const end = parseClock(quiet?.end ?? "08:00");
  if (start === null || end === null || start === end) return false;
  let minutes: number;
  try {
    minutes = clockMinutes(now, timeZone);
  } catch {
    minutes = clockMinutes(now, "America/Vancouver");
  }
  if (start < end) return minutes >= start && minutes < end;
  return minutes >= start || minutes < end;
}

export function addDays(isoDate: string, days: number): string {
  const [year, month, day] = isoDate.split("-").map((part) => Number(part));
  const date = new Date(Date.UTC(year, month - 1, day));
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function estimateShelfDays(name: string, storage: StoragePlace | null): number | null {
  const key = name.toLowerCase();
  const match = Object.keys(FRIDGE_DAYS).find((food) => key.includes(food));
  if (!match) return null;
  const days = FRIDGE_DAYS[match];
  if (storage === "freezer") return Math.max(days, 30);
  if (storage === "pantry" && ["rice", "pasta", "bread"].some((food) => key.includes(food))) {
    return key.includes("bread") ? 5 : 180;
  }
  return days;
}

export function normalizeName(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

export function asStringList(value: unknown): string[] | null {
  if (!Array.isArray(value)) return null;
  const items = value.filter((item): item is string => typeof item === "string" && item.trim().length > 0);
  return items.map((item) => item.trim().slice(0, 80));
}

function uniqAppend(current: string[], incoming: string[]): string[] {
  const seen = new Set(current.map((item) => item.toLowerCase()));
  const next = [...current];
  for (const item of incoming) {
    if (seen.has(item.toLowerCase())) continue;
    seen.add(item.toLowerCase());
    next.push(item);
  }
  return next.slice(0, 40);
}

function mark(user: UserDoc, field: EssentialField) {
  if (!user.onboarding.completedFields.includes(field)) user.onboarding.completedFields.push(field);
}

function touchOnboarding(user: UserDoc, now: string) {
  if (user.onboarding.status === "not_started") {
    user.onboarding.status = "in_progress";
    user.onboarding.startedAt = now;
  }
  if (user.onboarding.status === "in_progress" && missingEssential(user).length === 0) {
    user.onboarding.status = "completed";
    user.onboarding.completedAt = now;
  }
}

function applyList(
  current: string[],
  update: MemoryUpdate,
): string[] {
  const incoming = asStringList(update.value) ?? (typeof update.value === "string" ? [update.value.trim()] : []);
  if (update.operation === "REMOVE") {
    if (incoming.length === 0) return [];
    const drop = new Set(incoming.map((item) => item.toLowerCase()));
    return current.filter((item) => !drop.has(item.toLowerCase()));
  }
  if (update.operation === "UPDATE") return incoming.slice(0, 40);
  return uniqAppend(current, incoming);
}

/** Applies extractor output. Temporary notes stay out of the profile. Unconfirmed allergies are not stored as fact. */
export function applyMemoryUpdates(user: UserDoc, updates: MemoryUpdate[], now = new Date()): string[] {
  const applied: string[] = [];
  const at = now.toISOString();
  for (const update of updates) {
    if (!update || update.operation === "NONE") continue;
    const confidence = update.confidence ?? 0;
    if (update.duration === "temporary") {
      if (typeof update.value === "string" && update.value.trim()) {
        user.temporaryContext = [...user.temporaryContext, update.value.trim()].slice(-8);
        applied.push(`temporary:${update.field}`);
      }
      continue;
    }
    if (update.duration === "uncertain" || update.needsConfirmation || confidence < 0.6) {
      if (!user.onboarding.pendingConfirmations.includes(update.field)) {
        user.onboarding.pendingConfirmations.push(update.field);
      }
      continue;
    }
    const field = update.field;
    if (field === "preferredName" && typeof update.value === "string" && update.value.trim()) {
      user.profile.preferredName = update.value.trim().slice(0, 80);
      mark(user, "preferredName");
      applied.push(field);
    } else if (field === "householdSize" && typeof update.value === "number" && update.value >= 1 && update.value <= 20) {
      user.profile.householdSize = Math.round(update.value);
      mark(user, "householdSize");
      applied.push(field);
    } else if (field === "timezone" && typeof update.value === "string") {
      try {
        Intl.DateTimeFormat("en-CA", { timeZone: update.value });
        user.profile.timezone = update.value;
        applied.push(field);
      } catch {
        /* ignore invalid zones */
      }
    } else if (field === "allergies") {
      const confirmed = update.operation === "CONFIRM" || user.dietary.allergiesConfirmed;
      if (!confirmed && update.operation !== "ADD" && update.operation !== "UPDATE" && update.operation !== "REMOVE") {
        continue;
      }
      if (update.operation !== "CONFIRM" && !update.evidence) continue;
      user.dietary.allergies = applyList(user.dietary.allergies, update);
      user.dietary.allergiesConfirmed = true;
      mark(user, "allergies");
      applied.push(field);
    } else if (field === "dietaryRestrictions") {
      user.dietary.restrictions = applyList(user.dietary.restrictions, update);
      mark(user, "dietaryRestrictions");
      applied.push(field);
    } else if (field === "dislikedIngredients") {
      user.dietary.dislikedIngredients = applyList(user.dietary.dislikedIngredients, update);
      applied.push(field);
    } else if (field === "favoriteIngredients") {
      user.dietary.favoriteIngredients = applyList(user.dietary.favoriteIngredients, update);
      applied.push(field);
    } else if (field === "favoriteCuisines") {
      user.dietary.favoriteCuisines = applyList(user.dietary.favoriteCuisines, update);
      applied.push(field);
    } else if (field === "favoriteMeals") {
      user.dietary.favoriteMeals = applyList(user.dietary.favoriteMeals, update);
      applied.push(field);
    } else if (field === "skillLevel" && typeof update.value === "string") {
      user.cooking.skillLevel = update.value.trim().slice(0, 40);
      mark(user, "skillLevel");
      applied.push(field);
    } else if (field === "equipment") {
      user.cooking.equipment = applyList(user.cooking.equipment, update);
      mark(user, "equipment");
      applied.push(field);
    } else if (field === "preferredCookingMinutes" && typeof update.value === "number") {
      user.cooking.preferredCookingMinutes = Math.max(1, Math.min(240, Math.round(update.value)));
      applied.push(field);
    } else if (field === "commonPantryIngredients") {
      user.cooking.commonPantryIngredients = applyList(user.cooking.commonPantryIngredients, update);
      applied.push(field);
    } else if (field === "occasionalServingSize" && typeof update.value === "number" && update.value >= 1 && update.value <= 20) {
      user.lifestyle.occasionalServingSize = Math.round(update.value);
      applied.push(field);
    } else if (field === "weeklyGroceryBudget" && typeof update.value === "number") {
      user.lifestyle.weeklyGroceryBudget = Math.max(0, update.value);
      applied.push(field);
    } else if (field === "currency" && typeof update.value === "string") {
      user.lifestyle.currency = update.value.trim().slice(0, 8);
      applied.push(field);
    } else if (field === "shoppingFrequency" && typeof update.value === "string") {
      user.lifestyle.shoppingFrequency = update.value.trim().slice(0, 40);
      applied.push(field);
    } else if (field === "goals") {
      user.goals = applyList(user.goals, update);
      mark(user, "goals");
      applied.push(field);
    } else if (field === "notificationConsent" && typeof update.value === "boolean") {
      user.notifications.enabled = update.value;
      if (update.value && user.notifications.expirationReminders === null) {
        user.notifications.expirationReminders = true;
      }
      mark(user, "notificationConsent");
      applied.push(field);
    } else if (field === "quietHours" && update.value && typeof update.value === "object") {
      const window = update.value as { start?: unknown; end?: unknown };
      if (typeof window.start === "string" && typeof window.end === "string" && parseClock(window.start) !== null && parseClock(window.end) !== null) {
        user.notifications.quietHours = { start: window.start, end: window.end };
        applied.push(field);
      }
    }
  }
  user.onboarding.pendingConfirmations = user.onboarding.pendingConfirmations.filter(
    (field) => !applied.includes(field),
  );
  touchOnboarding(user, at);
  user.updatedAt = at;
  return applied;
}

export function forgetField(user: UserDoc, field: string, value?: string): boolean {
  const drop = value?.toLowerCase();
  const removeFrom = (list: string[]) => (drop ? list.filter((item) => item.toLowerCase() !== drop) : []);
  switch (field) {
    case "preferredName":
      user.profile.preferredName = null;
      break;
    case "allergies":
      user.dietary.allergies = removeFrom(user.dietary.allergies);
      if (!drop) user.dietary.allergiesConfirmed = false;
      break;
    case "dietaryRestrictions":
      user.dietary.restrictions = removeFrom(user.dietary.restrictions);
      break;
    case "dislikedIngredients":
      user.dietary.dislikedIngredients = removeFrom(user.dietary.dislikedIngredients);
      break;
    case "favoriteCuisines":
      user.dietary.favoriteCuisines = removeFrom(user.dietary.favoriteCuisines);
      break;
    case "favoriteMeals":
      user.dietary.favoriteMeals = removeFrom(user.dietary.favoriteMeals);
      break;
    case "equipment":
      user.cooking.equipment = removeFrom(user.cooking.equipment);
      break;
    case "goals":
      user.goals = removeFrom(user.goals);
      break;
    case "temporaryContext":
      user.temporaryContext = [];
      break;
    default:
      return false;
  }
  user.updatedAt = new Date().toISOString();
  return true;
}

export function newId(): string {
  return randomUUID();
}

export function daysUntil(isoDate: string, today: string): number {
  const start = Date.parse(`${today}T00:00:00Z`);
  const end = Date.parse(`${isoDate}T00:00:00Z`);
  return Math.round((end - start) / 86_400_000);
}

export function publicProfile(user: UserDoc) {
  return {
    preferredName: user.profile.preferredName,
    householdSize: user.profile.householdSize,
    timezone: user.profile.timezone,
    dietary: user.dietary,
    cooking: user.cooking,
    lifestyle: user.lifestyle,
    goals: user.goals,
    notifications: user.notifications,
    onboarding: {
      status: user.onboarding.status,
      completedFields: user.onboarding.completedFields,
      skippedFields: user.onboarding.skippedFields,
      pendingConfirmations: user.onboarding.pendingConfirmations,
    },
  };
}
