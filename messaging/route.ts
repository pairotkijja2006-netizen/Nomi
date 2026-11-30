import { templates } from "./conversationTemplates";
import { correctPending } from "./images";
import { displayName, render } from "./render";
import type { UserDoc } from "./domain";
import {
  cookingCommand,
  isFarewell,
  isFridgeQuery,
  isGreeting,
  isHelp,
  isNo,
  isStopReminders,
  isThanks,
  isYes,
} from "./parse";
import { onboardingOpen } from "./onboarding";
import type { Store } from "./store";
import { executeTool, type ToolSession } from "./tools";
import { tryRecipe } from "./recipe-fast";
import { recordLocal } from "./usage";

export type Route =
  | "TEMPLATE_RESPONSE"
  | "ONBOARDING"
  | "INVENTORY_QUERY"
  | "INVENTORY_UPDATE"
  | "RECEIPT_SCAN"
  | "RECIPE_GENERATION"
  | "MEAL_PLANNING"
  | "COOKING_SESSION"
  | "REMINDER_MANAGEMENT"
  | "MEMORY_UPDATE"
  | "GENERAL_AI_CONVERSATION";

function session(user: UserDoc) {
  return user.sessions.find((item) => item.id === user.activeSessionId && item.status === "active") ?? null;
}

function listInventory(user: UserDoc): string {
  if (user.inventory.length === 0) return templates.inventoryEmpty;
  const items = user.inventory
    .slice(0, 20)
    .map((item) => `${item.name}${item.quantity !== null ? ` (${item.quantity}${item.unit ? ` ${item.unit}` : ""})` : ""}`)
    .join("\n");
  return render(templates.inventoryList, { items });
}

/** Handles a message with no model call. Returns null when Gemini should take it. */
export async function localRoute(user: UserDoc, text: string, store: Store): Promise<{ route: Route; reply: string } | null> {
  const value = text.trim();
  const active = session(user);
  const command = active ? cookingCommand(value) : null;
  if (command && active) {
    const tool = { user, deleted: false } satisfies ToolSession;
    if (command === "repeat") {
      recordLocal("COOKING_SESSION", "Repeated the current step.");
      return {
        route: "COOKING_SESSION",
        reply: render(templates.cookingStep, {
          stepNumber: active.stepIndex + 1,
          totalSteps: active.steps.length,
          step: active.steps[active.stepIndex] ?? "",
        }),
      };
    }
    if (command === "previous") {
      const result = await executeTool("updateCookingSession", { stepIndex: Math.max(0, active.stepIndex - 1) }, tool, store);
      if (!result.ok) return null;
      const stepIndex = Math.max(0, active.stepIndex);
      recordLocal("COOKING_SESSION", "Moved to the previous step.");
      return {
        route: "COOKING_SESSION",
        reply: render(templates.cookingStep, {
          stepNumber: stepIndex + 1,
          totalSteps: active.steps.length,
          step: active.steps[stepIndex] ?? "",
        }),
      };
    }
    const result = await executeTool("nextCookingStep", {}, tool, store);
    if (!result.ok) return null;
    if (result.done === true) {
      await executeTool("completeCookingSession", {}, tool, store);
      recordLocal("COOKING_SESSION", "Finished the recipe.");
      return { route: "COOKING_SESSION", reply: render(templates.cookingDoneAsk, { name: displayName(user.profile.preferredName) }) };
    }
    recordLocal("COOKING_SESSION", "Advanced one step.");
    return {
      route: "COOKING_SESSION",
      reply: render(templates.cookingStep, {
        stepNumber: Number(result.stepIndex) + 1,
        totalSteps: active.steps.length,
        step: String(result.step ?? ""),
      }),
    };
  }

  if (user.pendingReceipt && !isYes(value) && !isNo(value)) {
    const updated = correctPending(user, value);
    if (updated) {
      await store.save(user);
      recordLocal("RECEIPT_SCAN", "Applied corrections without reading the image again.");
      return { route: "RECEIPT_SCAN", reply: updated };
    }
  }
  if (user.pendingReceipt && isYes(value) && user.onboarding.questionId !== "consent" && user.onboarding.questionId !== "notificationConsent") {
    const tool = { user, deleted: false };
    const saved = await executeTool("confirmPendingReceipt", {}, tool, store);
    if (!saved.ok) return null;
    const count = Array.isArray(saved.items) ? saved.items.length : 0;
    recordLocal("RECEIPT_SCAN", "Saved a confirmed receipt.");
    return { route: "RECEIPT_SCAN", reply: render(templates.receiptSaved, { itemCount: count }) };
  }
  if (user.pendingReceipt && isNo(value) && user.onboarding.questionId !== "consent" && user.onboarding.questionId !== "notificationConsent") {
    const discarded = await executeTool("discardPendingReceipt", {}, { user, deleted: false }, store);
    if (!discarded.ok) return null;
    recordLocal("RECEIPT_SCAN", "Discarded a receipt.");
    return { route: "RECEIPT_SCAN", reply: templates.receiptDiscarded };
  }

  if (isFridgeQuery(value)) {
    recordLocal("INVENTORY", "Retrieved inventory from the store.");
    return { route: "INVENTORY_QUERY", reply: listInventory(user) };
  }
  if (isStopReminders(value)) {
    user.notifications.enabled = false;
    user.notifications.expirationReminders = false;
    await store.save(user);
    recordLocal("REMINDER_MANAGEMENT", "Turned reminders off.");
    return { route: "REMINDER_MANAGEMENT", reply: templates.remindersOff };
  }
  if (!onboardingOpen(user) && isThanks(value)) {
    recordLocal("TEMPLATE_RESPONSE", "Sent a thanks.");
    return { route: "TEMPLATE_RESPONSE", reply: templates.thanks };
  }
  if (!onboardingOpen(user) && isHelp(value)) {
    recordLocal("TEMPLATE_RESPONSE", "Sent help.");
    return { route: "TEMPLATE_RESPONSE", reply: templates.help };
  }
  if (!onboardingOpen(user) && isFarewell(value)) {
    recordLocal("TEMPLATE_RESPONSE", "Sent a farewell.");
    return { route: "TEMPLATE_RESPONSE", reply: render(templates.farewell, { name: user.profile.preferredName ? `, ${user.profile.preferredName}` : "" }) };
  }
  if (!onboardingOpen(user)) {
    const recipe = await tryRecipe(user, value, store);
    if (recipe) {
      recordLocal("RECIPE_GENERATION", "Filled a recipe template without a new model recipe.");
      return { route: "RECIPE_GENERATION", reply: recipe };
    }
  }
  if (isGreeting(value) && !onboardingOpen(user)) {
    const name = user.profile.preferredName ? ` ${user.profile.preferredName}` : "";
    recordLocal("TEMPLATE_RESPONSE", "Sent a returning greeting.");
    return { route: "TEMPLATE_RESPONSE", reply: render(templates.returning, { name }) };
  }
  return null;
}
