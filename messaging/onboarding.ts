import { Type } from "@google/genai";
import { templates, type QuestionId } from "./conversationTemplates";
import { displayName } from "./render";
import { render } from "./render";
import { ensureUser, type MemoryUpdate, type UserDoc } from "./domain";
import { generateJson, jsonObject, liteModel } from "./gemini";
import { isGreeting, isHelp, isNo, isPause, isResume, isSkip, isYes, localAnswer, saveUpdates } from "./parse";
import { EXTRACT_PROMPT } from "./prompts/extract";
import type { Store } from "./store";
import { recordRoute, setFeature } from "./usage";

const ORDER: QuestionId[] = [
  "preferredName",
  "householdSize",
  "allergies",
  "dietaryRestrictions",
  "foodPreferences",
  "skillLevel",
  "equipment",
  "cookingDuration",
  "goals",
  "notificationConsent",
  "timezone",
];

function answered(user: UserDoc, question: QuestionId): boolean {
  if (user.onboarding.skippedFields.includes(question) || user.onboarding.completedFields.includes(question)) return true;
  if (question === "preferredName") return Boolean(user.profile.preferredName);
  if (question === "householdSize") return user.profile.householdSize !== null;
  if (question === "allergies") return user.dietary.allergiesConfirmed;
  if (question === "dietaryRestrictions") return user.onboarding.completedFields.includes("dietaryRestrictions");
  if (question === "foodPreferences") return user.onboarding.completedFields.includes("foodPreferences");
  if (question === "skillLevel") return Boolean(user.cooking.skillLevel);
  if (question === "equipment") return user.cooking.equipment.length > 0 || user.onboarding.completedFields.includes("equipment");
  if (question === "cookingDuration") return user.cooking.preferredCookingMinutes !== null;
  if (question === "goals") return user.goals.length > 0;
  if (question === "notificationConsent") return user.notifications.enabled !== null;
  if (question === "timezone") return Boolean(user.profile.timezone) || user.notifications.enabled !== true;
  return false;
}

export function nextQuestion(user: UserDoc): QuestionId | "done" {
  for (const question of ORDER) {
    if (!answered(user, question)) return question;
  }
  return "done";
}

export function questionText(user: UserDoc, question: QuestionId): string {
  return render(templates.onboarding[question], { name: displayName(user.profile.preferredName) });
}

function finish(user: UserDoc): string {
  user.onboarding.status = "completed";
  user.onboarding.completedAt = new Date().toISOString();
  user.onboarding.questionId = null;
  return render(templates.completion, { name: displayName(user.profile.preferredName) });
}

function ask(user: UserDoc, question: QuestionId): string {
  user.onboarding.status = "in_progress";
  user.onboarding.questionId = question;
  if (!user.onboarding.startedAt) user.onboarding.startedAt = new Date().toISOString();
  const text = questionText(user, question);
  user.onboarding.lastQuestion = text;
  return text;
}

function advance(user: UserDoc): string {
  const next = nextQuestion(user);
  if (next === "done") return finish(user);
  return ask(user, next);
}

function mark(user: UserDoc, question: QuestionId) {
  if (!user.onboarding.completedFields.includes(question)) user.onboarding.completedFields.push(question);
}

type Extraction = {
  intent?: string;
  needsClarification?: boolean;
  fields?: { field?: string; value?: string; operation?: string; duration?: string; confidence?: number }[];
};

function asUpdates(parsed: Extraction): MemoryUpdate[] {
  const updates: MemoryUpdate[] = [];
  for (const row of parsed.fields ?? []) {
    if (!row.field || !row.operation || !row.duration) continue;
    if (!["ADD", "UPDATE", "REMOVE", "CONFIRM"].includes(row.operation)) continue;
    if (!["persistent", "temporary", "uncertain"].includes(row.duration)) continue;
    let value: unknown = row.value;
    if (typeof value === "string" && /^-?\d+(\.\d+)?$/.test(value)) value = Number(value);
    if (value === "true") value = true;
    if (value === "false") value = false;
    if (typeof value === "string" && ["allergies", "dietaryRestrictions", "favoriteCuisines", "dislikedIngredients", "favoriteIngredients", "kitchenEquipment", "goals"].includes(row.field)) {
      value = value.split(",").map((part) => part.trim()).filter(Boolean);
    }
    updates.push({
      field: row.field,
      value,
      operation: row.operation as MemoryUpdate["operation"],
      duration: row.duration as MemoryUpdate["duration"],
      confidence: row.confidence ?? 0.8,
      evidence: "stated",
    });
  }
  return updates;
}

async function interpret(user: UserDoc, question: QuestionId, text: string): Promise<Extraction | null> {
  setFeature("extract");
  const parsed = await generateJson(
    EXTRACT_PROMPT,
    JSON.stringify({
      questionId: question,
      question: questionText(user, question),
      message: text,
      profile: {
        preferredName: user.profile.preferredName,
        householdSize: user.profile.householdSize,
        allergiesConfirmed: user.dietary.allergiesConfirmed,
        allergies: user.dietary.allergies,
        restrictions: user.dietary.restrictions,
      },
      pendingConfirmations: user.onboarding.pendingConfirmations,
    }),
    jsonObject({
      intent: { type: Type.STRING },
      needsClarification: { type: Type.BOOLEAN },
      clarificationReason: { type: Type.STRING, nullable: true },
      fields: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            field: { type: Type.STRING },
            value: { type: Type.STRING, nullable: true },
            operation: { type: Type.STRING },
            duration: { type: Type.STRING },
            confidence: { type: Type.NUMBER, nullable: true },
          },
          required: ["field", "operation", "duration"],
        },
      },
    }),
    undefined,
    liteModel(),
  );
  return parsed && typeof parsed === "object" ? (parsed as Extraction) : null;
}

/** Runs the scripted onboarding. Returns null when this message is not an onboarding turn. */
export async function handleOnboarding(user: UserDoc, text: string, store: Store): Promise<string | null> {
  ensureUser(user);
  if (user.onboarding.status === "completed" || user.onboarding.status === "declined") return null;

  if (user.onboarding.status === "not_started") {
    user.onboarding.status = "in_progress";
    user.onboarding.questionId = "consent";
    user.onboarding.startedAt = new Date().toISOString();
    user.onboarding.lastQuestion = templates.welcome;
    await store.save(user);
    recordRoute("ONBOARDING", "Welcome message sent.");
    return templates.welcome;
  }

  if (isHelp(text) && user.onboarding.questionId) {
    const question = user.onboarding.questionId === "consent" ? templates.welcome : questionText(user, user.onboarding.questionId as QuestionId);
    recordRoute("ONBOARDING", "Sent help without a model call.");
    return `${templates.help}\n\n${question}`;
  }

  if (user.onboarding.status === "paused") {
    if (!isResume(text) && !isYes(text)) {
      recordRoute("ONBOARDING", "Onboarding stayed paused.");
      return templates.paused;
    }
    user.onboarding.status = "in_progress";
  }

  if (!user.onboarding.questionId) {
    const reply = advance(user);
    await store.save(user);
    recordRoute("ONBOARDING", "Resumed at the next unanswered question.");
    return reply;
  }

  if (user.onboarding.questionId === "consent") {
    if (isYes(text)) {
      user.memoryConsent.personalization = true;
      const reply = advance(user);
      await store.save(user);
      recordRoute("ONBOARDING", "Consent accepted locally.");
      return reply;
    }
    if (isNo(text)) {
      user.onboarding.status = "declined";
      user.memoryConsent.personalization = false;
      await store.save(user);
      recordRoute("ONBOARDING", "Onboarding declined locally.");
      return templates.declined;
    }
    if (isGreeting(text)) {
      recordRoute("ONBOARDING", "Repeated the welcome.");
      return templates.welcome;
    }
    if (isPause(text)) {
      user.onboarding.status = "paused";
      await store.save(user);
      recordRoute("ONBOARDING", "Onboarding paused locally.");
      return templates.paused;
    }
    const extracted = await interpret(user, "preferredName", text).catch(() => null);
    if (extracted?.intent === "decline") {
      user.onboarding.status = "declined";
      await store.save(user);
      recordRoute("ONBOARDING", "Onboarding declined.");
      return templates.declined;
    }
    if (extracted?.intent === "needs_help") return null;
    if (extracted?.intent === "answer") {
      saveUpdates(user, asUpdates(extracted));
      const reply = advance(user);
      await store.save(user);
      recordRoute("ONBOARDING", "Consent answer extracted.");
      return reply;
    }
    recordRoute("ONBOARDING", "Waiting for a yes or no.");
    return templates.welcome;
  }

  const current = (user.onboarding.questionId === "consent" ? nextQuestion(user) : user.onboarding.questionId) as QuestionId | "done";
  if (current === "done") {
    const reply = finish(user);
    await store.save(user);
    return reply;
  }

  if (isPause(text)) {
    user.onboarding.status = "paused";
    await store.save(user);
    recordRoute("ONBOARDING", "Onboarding paused locally.");
    return templates.paused;
  }

  const local = localAnswer(current, text);
  if (local === "skip" || isSkip(text)) {
    if (!user.onboarding.skippedFields.includes(current)) user.onboarding.skippedFields.push(current);
    const reply = advance(user);
    await store.save(user);
    recordRoute("ONBOARDING", `${current} skipped locally.`);
    return reply;
  }
  if (local === "pause") {
    user.onboarding.status = "paused";
    await store.save(user);
    recordRoute("ONBOARDING", "Onboarding paused locally.");
    return templates.paused;
  }
  if (local && local !== "decline") {
    saveUpdates(user, local);
    mark(user, current);
    const reply = advance(user);
    await store.save(user);
    recordRoute("ONBOARDING", `${current} parsed locally.`);
    return reply;
  }

  let extracted: Extraction | null = null;
  try {
    extracted = await interpret(user, current, text);
  } catch (error) {
    console.error("[nomi] extract", error);
    recordRoute("ONBOARDING", "Extraction failed.");
    return templates.clarify;
  }
  if (!extracted || extracted.intent === "unclear" || extracted.needsClarification) {
    recordRoute("ONBOARDING", "Asked for a short answer without repeating the question.");
    return templates.clarify;
  }
  if (extracted.intent === "skip") {
    if (!user.onboarding.skippedFields.includes(current)) user.onboarding.skippedFields.push(current);
  } else if (extracted.intent === "pause") {
    user.onboarding.status = "paused";
    await store.save(user);
    recordRoute("ONBOARDING", "Onboarding paused.");
    return templates.paused;
  } else if (extracted.intent === "decline") {
    user.onboarding.status = "declined";
    await store.save(user);
    recordRoute("ONBOARDING", "Onboarding declined.");
    return templates.declined;
  } else if (extracted.intent === "needs_help") {
    recordRoute("ONBOARDING", "User asked for help first.");
    return null;
  } else {
    const applied = saveUpdates(user, asUpdates(extracted));
    if (applied.length === 0 && extracted.intent === "answer") {
      recordRoute("ONBOARDING", "Nothing reliable was extracted.");
      return templates.clarify;
    }
    mark(user, current);
    for (const field of applied) {
      const match = ORDER.find((question) => question === field || (field === "skillLevel" && question === "skillLevel"));
      if (match) mark(user, match);
      if (field === "favoriteCuisines" || field === "dislikedIngredients") mark(user, "foodPreferences");
      if (field === "preferredCookingMinutes") mark(user, "cookingDuration");
    }
  }
  const reply = advance(user);
  await store.save(user);
  recordRoute("ONBOARDING", "Complex answer extracted.");
  return reply;
}

export function continueOnboarding(user: UserDoc): string | null {
  if (user.onboarding.status === "completed" || user.onboarding.status === "declined") return null;
  return advance(user);
}

export function onboardingOpen(user: UserDoc): boolean {
  ensureUser(user);
  return user.onboarding.status !== "completed" && user.onboarding.status !== "declined";
}
