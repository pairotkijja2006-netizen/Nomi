export type ProcessingStatus =
  | "idle"
  | "processing"
  | "generating_recipe"
  | "awaiting_confirmation"
  | "saving_recipe"
  | "sending_response"
  | "completed"
  | "failed"
  | "cancelled";

export type ProcessingState = {
  status: ProcessingStatus;
  requestId: string | null;
  messageGuid: string | null;
  requestType: string | null;
  originalText: string | null;
  startedAt: string | null;
  ackSent: boolean;
  busySent: boolean;
  recipeId: string | null;
  expiresAt: string | null;
  updatedAt: string | null;
  cancelled: boolean;
};

const ACTIVE = new Set<ProcessingStatus>(["processing", "generating_recipe", "saving_recipe", "sending_response"]);

export const LOCK_MS = 90_000;
export const RECIPE_ACK_MS = 2_500;

export function idleProcessing(): ProcessingState {
  return {
    status: "idle",
    requestId: null,
    messageGuid: null,
    requestType: null,
    originalText: null,
    startedAt: null,
    ackSent: false,
    busySent: false,
    recipeId: null,
    expiresAt: null,
    updatedAt: null,
    cancelled: false,
  };
}

export function processingActive(state: ProcessingState | null | undefined, now: number): boolean {
  if (!state || !ACTIVE.has(state.status) || state.cancelled) return false;
  if (!state.expiresAt) return false;
  return Date.parse(state.expiresAt) > now;
}

export function lockDecision(
  current: ProcessingState | null | undefined,
  now: number,
  request: { guid: string; text: string; type: string; requestId: string },
): { action: "acquire"; state: ProcessingState } | { action: "busy"; notify: boolean; state: ProcessingState } {
  const state = current ?? idleProcessing();
  if (processingActive(state, now)) {
    const notify = !state.busySent && !state.ackSent;
    return { action: "busy", notify, state: { ...state, busySent: state.busySent || notify, updatedAt: new Date(now).toISOString() } };
  }
  const started = new Date(now).toISOString();
  return {
    action: "acquire",
    state: {
      status: request.type === "recipe" ? "generating_recipe" : "processing",
      requestId: request.requestId,
      messageGuid: request.guid,
      requestType: request.type,
      originalText: request.text.slice(0, 280),
      startedAt: started,
      ackSent: false,
      busySent: false,
      recipeId: null,
      expiresAt: new Date(now + LOCK_MS).toISOString(),
      updatedAt: started,
      cancelled: false,
    },
  };
}

export function shouldSendRecipeAck(elapsedMs: number, finished: boolean, recipeRequest: boolean, ackSent: boolean): boolean {
  return recipeRequest && !finished && !ackSent && elapsedMs >= RECIPE_ACK_MS;
}
