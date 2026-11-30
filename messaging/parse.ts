import { applyMemoryUpdates, type MemoryUpdate, type UserDoc } from "./domain";
import type { QuestionId } from "./conversationTemplates";

const YES = /^(y|yes|yeah|yep|yup|sure|ok|okay|please do|go ahead|sure go ahead|yes please|yeah sure|sounds good|let'?s go)[.!]*$/i;
const NO = /^(n|no|nope|nah)[.!]*$/i;
const SKIP = /^(skip|pass|rather not|prefer not to say)[.!]*$/i;
const PAUSE = /^(later|not now|pause|hold on)[.!]*$/i;
const RESUME = /^(continue|resume|let's continue|lets continue)[.!]*$/i;

export function plain(text: string): boolean {
  const words = text.trim().split(/\s+/);
  return words.length <= 6 && !/\b(but|and|also|except|sometimes|usually)\b/i.test(text);
}

export function isReceiptApproval(text: string): boolean {
  const value = text.trim().toLowerCase().replace(/[.!]+$/g, "");
  if (isYes(value)) return true;
  return /^(correct|that's right|thats right|looks good|looks right|all good|save|save them|save it|save everything|these are correct|these are the correct dates|these are the correct expiry dates|the dates are correct|the expiry dates are correct|dates are correct)$/.test(value);
}

export function isYes(text: string): boolean {
  return YES.test(text.trim());
}

export function isNo(text: string): boolean {
  return NO.test(text.trim());
}

export function isSkip(text: string): boolean {
  return SKIP.test(text.trim());
}

export function isPause(text: string): boolean {
  return PAUSE.test(text.trim());
}

export function isResume(text: string): boolean {
  return RESUME.test(text.trim());
}

export function isGreeting(text: string): boolean {
  return /^(hi+|hey+|hello|yo|sup|good morning|good evening)[.! ]*$/i.test(text.trim());
}

export function isThanks(text: string): boolean {
  return /^(thanks|thank you|ty|thx)[.!]*$/i.test(text.trim());
}

export function isHelp(text: string): boolean {
  return /^(help|what can you do)\??$/i.test(text.trim());
}

export function isFarewell(text: string): boolean {
  return /^(bye|goodbye|good night|goodnight|see you)[.!]*$/i.test(text.trim());
}

export function isFridgeQuery(text: string): boolean {
  return /^(what'?s in my fridge|what is in my fridge|show my fridge|my inventory|what do i have)\??$/i.test(text.trim());
}

export function isStopReminders(text: string): boolean {
  return /^(stop reminders|stop reminding me|turn off reminders|no more reminders)$/i.test(text.trim());
}

export function cookingCommand(text: string): "next" | "previous" | "repeat" | null {
  const value = text.trim().toLowerCase();
  if (/^(next|next step)$/.test(value)) return "next";
  if (/^(previous|previous step|back)$/.test(value)) return "previous";
  if (/^(repeat|repeat instructions|repeat that)$/.test(value)) return "repeat";
  return null;
}

const CITIES: Record<string, string> = {
  vancouver: "America/Vancouver",
  seattle: "America/Los_Angeles",
  "los angeles": "America/Los_Angeles",
  "san francisco": "America/Los_Angeles",
  calgary: "America/Edmonton",
  edmonton: "America/Edmonton",
  toronto: "America/Toronto",
  montreal: "America/Toronto",
  ottawa: "America/Toronto",
  winnipeg: "America/Winnipeg",
  halifax: "America/Halifax",
  "new york": "America/New_York",
  chicago: "America/Chicago",
  denver: "America/Denver",
};

const GOALS: Record<string, string[]> = {
  "1": ["save_money"],
  "2": ["reduce_food_waste"],
  "3": ["eat_healthier"],
  "4": ["learn_to_cook"],
  "5": ["save_money", "reduce_food_waste", "eat_healthier", "learn_to_cook"],
};

export function localAnswer(question: QuestionId, text: string): MemoryUpdate[] | "skip" | "pause" | "decline" | null {
  const value = text.trim();
  if (question === "equipment") {
    const text = value.toLowerCase().replace(/airfryer/g, "air fryer");
    const kit = ["stove", "oven", "microwave", "blender", "toaster", "rice cooker", "air fryer"];
    const excluded = text.match(/\b(?:except|but|without|no)\b\s+(?:an |a )?([a-z ]+?)$/i)?.[1]?.trim() ?? "";
    if (/\b(everything|all of them|all)\b/.test(text) || /\bno air fryer\b/.test(text)) {
      const kept = kit.filter((item) => !excluded || (!excluded.includes(item) && !item.includes(excluded.replace(/s$/, ""))));
      return [{ field: "equipment", value: kept.length ? kept : kit.filter((item) => item !== "air fryer"), operation: "UPDATE", duration: "persistent", confidence: 1, evidence: "equipment" }];
    }
  }
  if (question === "cookingDuration") {
    if (/\b15\b/.test(value)) return [{ field: "preferredCookingMinutes", value: 15, operation: "UPDATE", duration: "persistent", confidence: 1, evidence: "time" }];
    if (/\b45\b/.test(value)) return [{ field: "preferredCookingMinutes", value: 45, operation: "UPDATE", duration: "persistent", confidence: 1, evidence: "time" }];
    if (/\b30\b/.test(value) && /\bhour\b/i.test(value)) return [{ field: "preferredCookingMinutes", value: 45, operation: "UPDATE", duration: "persistent", confidence: 1, evidence: "time" }];
    if (/\bhour\b/i.test(value)) return [{ field: "preferredCookingMinutes", value: 60, operation: "UPDATE", duration: "persistent", confidence: 1, evidence: "time" }];
    if (/\b30\b/.test(value)) return [{ field: "preferredCookingMinutes", value: 30, operation: "UPDATE", duration: "persistent", confidence: 1, evidence: "time" }];
  }
  if (isSkip(value)) return "skip";
  if (isPause(value)) return "pause";
  if (!plain(value) && question !== "timezone") return null;

  if (question === "preferredName") {
    if (isYes(value) || isNo(value) || value.length > 40) return null;
    return [{ field: "preferredName", value, operation: "UPDATE", duration: "persistent", confidence: 1, evidence: "name" }];
  }
  if (question === "householdSize") {
    if (/^(just me|myself|only me|for myself|me|only myself|just myself|only for myself|just for myself|for me|just for me)$/i.test(value)) {
      return [{ field: "householdSize", value: 1, operation: "UPDATE", duration: "persistent", confidence: 1, evidence: "solo" }];
    }
    if (/^\d+$/.test(value)) {
      const size = Number(value);
      if (size < 1 || size > 20) return null;
      return [{ field: "householdSize", value: size, operation: "UPDATE", duration: "persistent", confidence: 1, evidence: "number" }];
    }
    return null;
  }
  if (question === "allergies") {
    if (isNo(value) || /^none$/i.test(value)) {
      return [{ field: "allergies", value: [], operation: "CONFIRM", duration: "persistent", confidence: 1, evidence: "none" }];
    }
    return null;
  }
  if (question === "dietaryRestrictions") {
    if (isNo(value) || /^none$/i.test(value)) {
      return [{ field: "dietaryRestrictions", value: [], operation: "UPDATE", duration: "persistent", confidence: 1, evidence: "none" }];
    }
    return null;
  }
  if (question === "skillLevel") {
    if (/^beginner$/i.test(value)) return [{ field: "skillLevel", value: "beginner", operation: "UPDATE", duration: "persistent", confidence: 1, evidence: "skill" }];
    if (/^(decent|intermediate|pretty decent)$/i.test(value)) return [{ field: "skillLevel", value: "intermediate", operation: "UPDATE", duration: "persistent", confidence: 1, evidence: "skill" }];
    if (/^(chef|master chef|advanced)$/i.test(value)) return [{ field: "skillLevel", value: "advanced", operation: "UPDATE", duration: "persistent", confidence: 1, evidence: "skill" }];
    return null;
  }
  if (question === "cookingDuration") return null;
  if (question === "goals") {
    const goals = GOALS[value] ?? (/^all( of the above)?$/i.test(value) ? GOALS["5"] : null);
    if (!goals) return null;
    return [{ field: "goals", value: goals, operation: "UPDATE", duration: "persistent", confidence: 1, evidence: "menu" }];
  }
  if (question === "notificationConsent") {
    if (isYes(value)) return [{ field: "notificationConsent", value: true, operation: "UPDATE", duration: "persistent", confidence: 1, evidence: "yes" }];
    if (isNo(value)) return [{ field: "notificationConsent", value: false, operation: "UPDATE", duration: "persistent", confidence: 1, evidence: "no" }];
    return null;
  }
  if (question === "timezone") {
    const city = CITIES[value.toLowerCase()];
    if (city) return [{ field: "timezone", value: city, operation: "UPDATE", duration: "persistent", confidence: 1, evidence: "city" }];
    if (/^[A-Za-z]+\/[A-Za-z_]+$/.test(value)) {
      try {
        Intl.DateTimeFormat("en-CA", { timeZone: value });
        return [{ field: "timezone", value, operation: "UPDATE", duration: "persistent", confidence: 1, evidence: "zone" }];
      } catch {
        return null;
      }
    }
    return null;
  }
  return null;
}

export function saveUpdates(user: UserDoc, updates: MemoryUpdate[]) {
  const mapped = updates.map((update) => {
    if (update.field === "cookingSkillLevel") return { ...update, field: "skillLevel" };
    if (update.field === "kitchenEquipment") return { ...update, field: "equipment" };
    if (update.field === "intolerances") return { ...update, field: "dietaryRestrictions" };
    return update;
  });
  return applyMemoryUpdates(user, mapped);
}
