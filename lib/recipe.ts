import { randomBytes, randomUUID } from "node:crypto";

export type RecipeIngredient = {
  name: string;
  quantity: number | null;
  unit: string | null;
  optional?: boolean;
};

export type IngredientAvailability = {
  name: string;
  status: "owned" | "short" | "missing" | "optional" | "unknown";
  need: string;
  have: string;
  note: string;
};

export type RecipeStep = {
  id: string;
  title: string;
  instruction: string;
  ingredients: RecipeIngredient[];
  timerSeconds: number | null;
  tip: string | null;
};

export type RecipeDifficulty = "easy" | "medium" | "hard";

export type PublicRecipe = {
  id: string;
  token: string;
  title: string;
  description: string | null;
  imageUrl: string | null;
  prepMinutes: number | null;
  cookMinutes: number | null;
  minutes: number | null;
  servings: number;
  difficulty: RecipeDifficulty | null;
  ingredients: RecipeIngredient[];
  equipment: string[];
  steps: RecipeStep[];
  usesInventory: boolean;
  availability?: IngredientAvailability[];
  substitutions?: string | null;
};

const FRACTIONS: [number, string][] = [
  [0.25, "¼"],
  [1 / 3, "⅓"],
  [0.5, "½"],
  [2 / 3, "⅔"],
  [0.75, "¾"],
];

const NUMBER_WORDS: Record<string, number> = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  thirteen: 13,
  fourteen: 14,
  fifteen: 15,
  twenty: 20,
  thirty: 30,
  forty: 40,
  fifty: 50,
  sixty: 60,
};

export type VoiceAction =
  | { type: "next" }
  | { type: "previous" }
  | { type: "repeat" }
  | { type: "start-timer"; seconds: number | null }
  | { type: "pause" }
  | { type: "resume" }
  | { type: "stop" }
  | { type: "reset" }
  | { type: "add"; seconds: number }
  | { type: "time-left" }
  | { type: "ingredients" }
  | { type: "progress" };

export function newRecipeToken(): string {
  return randomBytes(18).toString("base64url");
}

/** Phone links must be a public https origin. Localhost and LAN addresses are not reachable from iMessage. */
export function publicOrigin(): string | null {
  const railway = process.env.RAILWAY_PUBLIC_DOMAIN;
  if (railway) return `https://${railway}`;
  const explicit = process.env.NOMI_PUBLIC_URL || process.env.NEXT_PUBLIC_SITE_URL || "";
  if (/^https:\/\//.test(explicit) && !/localhost|127\.0\.0\.1/.test(explicit)) return explicit.replace(/\/$/, "");
  return null;
}

export function recipeUrl(token: string, mode: "view" | "cook" = "view"): string | null {
  const origin = publicOrigin();
  if (!origin) return null;
  const query = mode === "cook" ? "?mode=cook" : "?mode=view";
  return `${origin}/r/${token}${query}`;
}

export function formatQuantity(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return "";
  const whole = Math.floor(value);
  const fraction = value - whole;
  const match = FRACTIONS.find(([amount]) => Math.abs(fraction - amount) < 0.04);
  if (match && whole === 0) return match[1];
  if (match) return `${whole} ${match[1]}`;
  const rounded = Math.round(value * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : String(rounded);
}

export function formatAmount(quantity: number | null, unit: string | null): string {
  const amount = formatQuantity(quantity);
  if (!amount) return "";
  return unit ? `${amount} ${unit}` : amount;
}

export function scaleQuantity(quantity: number | null, baseServings: number, servings: number): number | null {
  if (quantity === null) return null;
  const base = baseServings > 0 ? baseServings : 1;
  const next = servings > 0 ? servings : base;
  return Math.round((quantity * next * 100) / base) / 100;
}

export function scaleIngredients(items: RecipeIngredient[], baseServings: number, servings: number): RecipeIngredient[] {
  return items.map((item) => ({ ...item, quantity: scaleQuantity(item.quantity, baseServings, servings) }));
}

/** Reads an explicit duration out of a step. Steps without one stay untimed. */
export function extractTimerSeconds(text: string): number | null {
  const range = text.match(/(\d+)\s*(?:-|–|to)\s*(\d+)\s*(seconds?|secs?|minutes?|mins?|hours?|hrs?)/i);
  const single = text.match(/(\d+(?:\.\d+)?)\s*(seconds?|secs?|minutes?|mins?|hours?|hrs?)/i);
  const found = range ?? single;
  if (!found) return null;
  const amount = range ? Number(range[2]) : Number(single?.[1]);
  const unit = (range ? range[3] : single?.[2] ?? "").toLowerCase();
  if (!Number.isFinite(amount) || amount <= 0) return null;
  if (unit.startsWith("hour") || unit.startsWith("hr")) return Math.round(amount * 3600);
  if (unit.startsWith("sec")) return Math.round(amount);
  return Math.round(amount * 60);
}

function cleanIngredient(value: unknown): RecipeIngredient | null {
  if (!value || typeof value !== "object") return null;
  const item = value as { name?: unknown; quantity?: unknown; unit?: unknown };
  const name = typeof item.name === "string" ? item.name.trim().slice(0, 80) : "";
  if (!name) return null;
  const quantity = typeof item.quantity === "number" && Number.isFinite(item.quantity) ? item.quantity : null;
  const unit = typeof item.unit === "string" && item.unit.trim() ? item.unit.trim().slice(0, 24) : null;
  return { name, quantity, unit };
}

function stepFromText(text: string, index: number): RecipeStep {
  const instruction = text.trim();
  const titled = instruction.split(/\s+[—–-]\s+/, 2);
  const title = titled.length === 2 && titled[0].length <= 48 ? titled[0] : `Step ${index + 1}`;
  const body = titled.length === 2 && titled[0].length <= 48 ? titled[1] : instruction;
  return {
    id: randomUUID(),
    title,
    instruction: body,
    ingredients: [],
    timerSeconds: extractTimerSeconds(instruction),
    tip: null,
  };
}

export function normalizeSteps(steps: unknown, guided: unknown): RecipeStep[] {
  if (Array.isArray(guided) && guided.length > 0) {
    return guided.flatMap((value, index) => {
      if (!value || typeof value !== "object") return [];
      const step = value as {
        title?: unknown;
        instruction?: unknown;
        ingredients?: unknown;
        timerSeconds?: unknown;
        tip?: unknown;
      };
      const instruction = typeof step.instruction === "string" ? step.instruction.trim() : "";
      if (!instruction) return [];
      const timer = typeof step.timerSeconds === "number" && step.timerSeconds > 0 ? Math.round(step.timerSeconds) : extractTimerSeconds(instruction);
      const ingredients = Array.isArray(step.ingredients) ? step.ingredients.flatMap((item) => cleanIngredient(item) ?? []) : [];
      return [{
        id: randomUUID(),
        title: typeof step.title === "string" && step.title.trim() ? step.title.trim().slice(0, 80) : `Step ${index + 1}`,
        instruction,
        ingredients,
        timerSeconds: timer,
        tip: typeof step.tip === "string" && step.tip.trim() ? step.tip.trim().slice(0, 240) : null,
      }];
    });
  }
  if (!Array.isArray(steps)) return [];
  return steps.flatMap((value, index) => (typeof value === "string" && value.trim() ? [stepFromText(value, index)] : []));
}

export function spokenDuration(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const rest = safe % 60;
  const parts: string[] = [];
  if (hours) parts.push(`${hours} ${hours === 1 ? "hour" : "hours"}`);
  if (minutes) parts.push(`${minutes} ${minutes === 1 ? "minute" : "minutes"}`);
  if (rest || parts.length === 0) parts.push(`${rest} ${rest === 1 ? "second" : "seconds"}`);
  return parts.join(" and ");
}

function numberFrom(words: string): number | null {
  const digits = words.match(/\d+(?:\.\d+)?/);
  if (digits) return Number(digits[1] ? digits[0] : digits[0]);
  const word = words.trim().toLowerCase().split(/\s+/)[0];
  return NUMBER_WORDS[word] ?? null;
}

function durationFrom(phrase: string): number | null {
  const match = phrase.match(/(\d+(?:\.\d+)?|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty|sixty)\s*(seconds?|secs?|minutes?|mins?|hours?|hrs?)/i);
  if (!match) return null;
  const amount = numberFrom(match[1]);
  if (amount === null) return null;
  const unit = match[2].toLowerCase();
  if (unit.startsWith("hour") || unit.startsWith("hr")) return Math.round(amount * 3600);
  if (unit.startsWith("sec")) return Math.round(amount);
  return Math.round(amount * 60);
}

export function parseVoiceCommand(transcript: string): VoiceAction | null {
  const text = transcript.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
  if (!text) return null;
  if (/\b(next step|next)\b/.test(text)) return { type: "next" };
  if (/\b(go back|previous step|previous)\b/.test(text)) return { type: "previous" };
  if (/\brepeat( step| instructions?)?\b/.test(text)) return { type: "repeat" };
  if (/\bhow much time\b|\btime is left\b|\btime left\b/.test(text)) return { type: "time-left" };
  if (/\bwhat ingredients\b|\bingredients do i need\b/.test(text)) return { type: "ingredients" };
  if (/\bwhat step\b|\bwhich step\b/.test(text)) return { type: "progress" };
  if (/\bpause\b/.test(text)) return { type: "pause" };
  if (/\bresume\b/.test(text)) return { type: "resume" };
  if (/\breset\b/.test(text)) return { type: "reset" };
  if (/\bstop\b/.test(text)) return { type: "stop" };
  const added = text.match(/\badd\b(.*)/);
  if (added) {
    const seconds = durationFrom(added[1]);
    if (seconds) return { type: "add", seconds };
  }
  if (/\bstart\b/.test(text) && /\btimer\b/.test(text)) {
    const custom = text.match(/\bfor\b(.*)/);
    return { type: "start-timer", seconds: custom ? durationFrom(custom[1]) : null };
  }
  return null;
}

export function difficultyLabel(value: RecipeDifficulty | null): string | null {
  if (value === "easy") return "Easy";
  if (value === "medium") return "Medium";
  if (value === "hard") return "A bit involved";
  return null;
}
