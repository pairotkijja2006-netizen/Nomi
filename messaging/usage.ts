type Feature =
  | "onboarding"
  | "extract"
  | "inventory"
  | "receipt"
  | "recipe"
  | "meal"
  | "cooking"
  | "reminder"
  | "memory"
  | "voice"
  | "general";

type Counters = {
  messages: number;
  geminiCalls: number;
  localReplies: number;
  inputTokens: number;
  outputTokens: number;
  estimatedUsd: number;
  failed: number;
  byUser: Record<string, number>;
  byFeature: Record<string, number>;
};

const totals: Counters = {
  messages: 0,
  geminiCalls: 0,
  localReplies: 0,
  inputTokens: 0,
  outputTokens: 0,
  estimatedUsd: 0,
  failed: 0,
  byUser: {},
  byFeature: {},
};

let callsThisTurn = 0;
let feature: Feature = "general";
let senderKey = "unknown";

function dailyCap(): number {
  const cap = Number(process.env.NOMI_DAILY_GEMINI_CALLS || 400);
  return Number.isFinite(cap) && cap > 0 ? cap : 400;
}

function rate(model: string, kind: "input" | "output"): number {
  const lite = model.includes("lite");
  const envName = lite
    ? kind === "input"
      ? process.env.GEMINI_LITE_INPUT_PER_M
      : process.env.GEMINI_LITE_OUTPUT_PER_M
    : kind === "input"
      ? process.env.GEMINI_FLASH_INPUT_PER_M
      : process.env.GEMINI_FLASH_OUTPUT_PER_M;
  const fallback = lite ? (kind === "input" ? 0.1 : 0.4) : kind === "input" ? 0.3 : 2.5;
  const parsed = Number(envName);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function beginTurn(senderHash: string) {
  callsThisTurn = 0;
  feature = "general";
  senderKey = senderHash.slice(0, 8);
  totals.messages += 1;
}

export function setFeature(next: Feature) {
  feature = next;
}

export function allowGeminiCall(): boolean {
  return totals.geminiCalls < dailyCap();
}

export function recordGemini(model: string, inputTokens: number, outputTokens: number, failed = false) {
  totals.geminiCalls += 1;
  callsThisTurn += 1;
  totals.inputTokens += inputTokens;
  totals.outputTokens += outputTokens;
  totals.byUser[senderKey] = (totals.byUser[senderKey] ?? 0) + 1;
  totals.byFeature[feature] = (totals.byFeature[feature] ?? 0) + 1;
  totals.estimatedUsd += (inputTokens * rate(model, "input") + outputTokens * rate(model, "output")) / 1_000_000;
  if (failed) totals.failed += 1;
}

export function recordLocal(route: string, detail: string) {
  totals.localReplies += 1;
  console.log(`[${route}] ${detail} Gemini calls: ${callsThisTurn}`);
}

export function recordRoute(route: string, detail: string) {
  console.log(`[${route}] ${detail} Gemini calls: ${callsThisTurn}`);
}

export function usageSnapshot() {
  return { ...totals, callsThisTurn };
}
