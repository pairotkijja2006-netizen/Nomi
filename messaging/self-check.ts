import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { parseWebhook } from "./webhook";
import { templates } from "./conversationTemplates";
import { applyMemoryUpdates, blankUser, isQuietHour, missingEssential } from "./domain";
import { nextQuestion } from "./onboarding";
import { localAnswer } from "./parse";
import { render } from "./render";
import { shouldReply } from "./inbound";
import { reminderDecision } from "./scheduler";
import { openFileStore } from "./store";
import { assessNeeds } from "../lib/quantities";
import { extractTimerSeconds, formatQuantity, parseVoiceCommand, scaleQuantity } from "../lib/recipe";
import { deductRecipeIngredients } from "../lib/recipe-store";
import { executeTool, mealPlanError, stageReceipt } from "./tools";

process.env.NOMI_DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "nomi-"));

function assert(condition: unknown, message: string) {
  if (!condition) throw new Error(message);
}

async function main() {
  const store = openFileStore();
  const alex = await store.getOrCreate("+12365550100");
  const other = await store.getOrCreate("+12365550199");

  const applied = applyMemoryUpdates(alex, [
    { field: "preferredName", value: "Alex", operation: "UPDATE", duration: "persistent", confidence: 0.95, evidence: "I'm Alex" },
    { field: "householdSize", value: 1, operation: "UPDATE", duration: "persistent", confidence: 0.95, evidence: "I cook for myself" },
    { field: "favoriteCuisines", value: ["Japanese"], operation: "ADD", duration: "persistent", confidence: 0.9, evidence: "love Japanese food" },
    { field: "dislikedIngredients", value: ["mushrooms"], operation: "ADD", duration: "persistent", confidence: 0.9, evidence: "hate mushrooms" },
    { field: "allergies", value: ["peanuts"], operation: "ADD", duration: "persistent", confidence: 0.95, evidence: "allergic to peanuts" },
    { field: "dietaryRestrictions", value: [], operation: "UPDATE", duration: "persistent", confidence: 0.9, evidence: "no dietary restrictions" },
    { field: "skillLevel", value: "beginner", operation: "UPDATE", duration: "persistent", confidence: 0.9, evidence: "I'm a beginner" },
    { field: "equipment", value: ["stove", "microwave"], operation: "ADD", duration: "persistent", confidence: 0.9, evidence: "I have a stove and microwave" },
    { field: "goals", value: ["save_money"], operation: "ADD", duration: "persistent", confidence: 0.8, evidence: "I want to save money" },
    { field: "notificationConsent", value: true, operation: "UPDATE", duration: "persistent", confidence: 0.9, evidence: "yes, remind me" },
  ]);
  assert(applied.includes("allergies"), "allergy was not saved");
  assert(alex.dietary.dislikedIngredients.includes("mushrooms"), "dislike was not saved");
  assert(alex.dietary.allergiesConfirmed, "allergy was not confirmed");
  assert(!alex.dietary.allergies.includes("mushrooms"), "a dislike was stored as an allergy");
  assert(missingEssential(alex).length === 0, `still missing ${missingEssential(alex).join(",")}`);
  assert(alex.onboarding.status === "completed", "onboarding did not complete");

  const skipped = blankUser("+100");
  applyMemoryUpdates(skipped, [
    { field: "allergies", value: ["peanuts"], operation: "ADD", duration: "persistent", confidence: 0.2, evidence: "maybe nuts" },
  ]);
  assert(skipped.dietary.allergies.length === 0, "a low-confidence allergy was stored");

  const temporary = blankUser("+101");
  applyMemoryUpdates(temporary, [
    { field: "favoriteMeals", value: "pasta tonight", operation: "ADD", duration: "temporary", confidence: 0.9, evidence: "I feel like pasta tonight" },
  ]);
  assert(temporary.dietary.favoriteMeals.length === 0, "a temporary craving was stored as a favorite");
  assert(temporary.temporaryContext.length === 1, "temporary context was dropped");

  const session = { user: alex, deleted: false };
  const added = await executeTool(
    "addIngredients",
    { userId: other.id, items: [{ name: "spinach", quantity: 2, unit: "bunch", storage: "fridge", purchasedOn: "2026-11-29" }] },
    session,
    store,
  );
  assert(added.ok, "spinach was not added");
  assert(other.inventory.length === 0, "another user's id changed their inventory");
  const rice = await executeTool("addIngredients", { items: [{ name: "rice", quantity: 2, unit: "cup" }] }, session, store);
  assert(rice.ok, "rice was not added");
  const half = await executeTool("updateIngredient", { name: "rice", delta: -1 }, session, store);
  assert(half.ok && (half.item as { quantity: number }).quantity === 1, "half the rice was not removed");

  const plan = mealPlanError(alex, [
    { date: "2026-11-30", name: "peanut noodles", minutes: 20, missing: [], ingredients: [{ name: "peanut sauce", quantity: 1, unit: "cup" }] },
  ]);
  assert(plan?.includes("peanut"), "an allergy was allowed into a meal plan");
  const over = mealPlanError(alex, [
    { date: "2026-11-30", name: "rice bowl", minutes: 15, missing: [], ingredients: [{ name: "rice", quantity: 5, unit: "cup" }] },
  ]);
  assert(over?.includes("only 1"), "the plan allocated more rice than inventory");
  const before = alex.inventory.reduce((sum, item) => sum + (item.quantity ?? 0), 0);
  const saved = await executeTool(
    "createMealPlan",
    { title: "Tomorrow", meals: [{ date: "2026-11-30", name: "spinach rice", minutes: 15, missing: [], ingredients: [{ name: "rice", quantity: 1, unit: "cup" }] }] },
    session,
    store,
  );
  assert(saved.ok, "a valid plan was rejected");
  const after = alex.inventory.reduce((sum, item) => sum + (item.quantity ?? 0), 0);
  assert(before === after, "planning changed the inventory");

  const hash = "abc123";
  assert(stageReceipt(alex, hash, [{ productName: "Milk", ingredientName: "milk", quantity: 1, unit: "L", price: 4, currency: "CAD", purchasedOn: "2026-11-29", category: "dairy", storage: "fridge", needsConfirmation: false, confidence: 0.9 }]).ok, "receipt did not stage");
  const confirmed = await executeTool("confirmPendingReceipt", {}, session, store);
  assert(confirmed.ok, "receipt was not saved");
  assert(stageReceipt(alex, hash, [{ productName: "Milk", ingredientName: "milk", quantity: 1, unit: "L", price: null, currency: null, purchasedOn: null, category: null, storage: "fridge", needsConfirmation: false, confidence: 0.9 }]).ok === false, "duplicate receipt was accepted");

  const quiet = isQuietHour(new Date("2026-11-30T07:30:00Z"), "America/Vancouver", null);
  const afternoon = isQuietHour(new Date("2026-11-29T23:00:00Z"), "America/Vancouver", null);
  assert(quiet, "10pm was treated as daytime");
  assert(!afternoon, "afternoon was treated as quiet hours");

  const reminder = {
    id: "r1",
    text: "Check the pasta",
    runAt: "2026-11-29T20:00:00.000Z",
    kind: "cooking" as const,
    status: "scheduled" as const,
    respectQuietHours: true,
    explicit: true,
    dedupeKey: null,
    createdAt: "2026-11-29T00:00:00.000Z",
  };
  assert(reminderDecision(reminder, alex, new Date("2026-11-30T07:30:00Z"), true) === "wait", "a quiet-hour reminder would have sent");
  const loud = { ...reminder, respectQuietHours: false };
  assert(reminderDecision(loud, alex, new Date("2026-11-30T07:30:00Z"), true) === "send", "an explicit timer was held for quiet hours");
  alex.notifications.enabled = false;
  const refused = await executeTool(
    "scheduleReminder",
    { text: "Boil water", runAt: new Date(Date.now() + 60_000).toISOString(), kind: "cooking", explicit: true },
    session,
    store,
  );
  assert(!refused.ok, "a reminder was scheduled after they were turned off");

  assert(shouldReply({ direction: "outbound", sender: { id: "nomi" }, content: { type: "text" } }) === false, "an outbound message would reply to itself");
  assert(shouldReply({ direction: "inbound", sender: { id: "+1" }, content: { type: "text" } }), "an inbound text was ignored");

  await executeTool("deleteUserData", { confirm: true }, session, store);
  assert(session.deleted, "delete did not flag the session");
  const again = await store.getOrCreate("+12365550100");
  assert(again.inventory.length === 0, "deleted data came back");
  assert(again.onboarding.status === "not_started", "deleted onboarding was kept");

  const fresh = blankUser("+199");
  assert(nextQuestion(fresh) === "preferredName", "a new user skipped the name question");
  const solo = localAnswer("householdSize", "just me");
  assert(Array.isArray(solo) && solo[0]?.value === 1, "solo cooking was not parsed locally");
  assert(localAnswer("householdSize", "mostly myself, but sometimes two") === null, "a mixed household answer was parsed locally");
  assert(render(templates.onboarding.householdSize, { name: "Alex" }).includes("Alex"), "the name placeholder was not filled");
  assert(!render(templates.welcome, {}).includes("{{"), "the welcome still has a placeholder");

  const parsed = parseWebhook({
    type: "new-message",
    data: {
      guid: "m1",
      text: "hi",
      isFromMe: false,
      handle: { address: "+12365550100" },
      chats: [{ guid: "iMessage;-;+12365550100" }],
    },
  });
  assert(parsed?.senderId === "+12365550100" && parsed.chatGuid.startsWith("iMessage;"), "webhook did not keep the chat");
  assert(parseWebhook({ type: "new-message", data: { guid: "m2", text: "echo", isFromMe: true, handle: { address: "+1" }, chats: [{ guid: "iMessage;-;+1" }] } }) === null, "Nomi's own message was accepted");
  const first = await store.claimMessage("m1", { senderId: "+12365550100", chatGuid: "iMessage;-;+12365550100" });
  const second = await store.claimMessage("m1", { senderId: "+12365550100", chatGuid: "iMessage;-;+12365550100" });
  assert(first.action === "process" && second.action === "skip", "the same message was claimed twice");
  assert(scaleQuantity(200, 2, 4) === 400, "servings did not scale");
  assert(formatQuantity(0.5) === "½", "half quantities should use a fraction");
  assert(extractTimerSeconds("Cook for 6–8 minutes, turning occasionally.") === 480, "a timed step lost its timer");
  assert(extractTimerSeconds("Stir until it looks combined.") === null, "an untimed step gained a timer");
  assert(parseVoiceCommand("Next step")?.type === "next", "next step was missed");
  assert(parseVoiceCommand("Start a timer for five minutes")?.type === "start-timer", "custom timer was missed");
  const extraTime = parseVoiceCommand("Add two minutes");
  assert(extraTime?.type === "add" && extraTime.seconds === 120, "add two minutes was missed");
  assert(parseVoiceCommand("Repeat instructions")?.type === "repeat", "repeat instructions was missed");
  const emptyKitchen = assessNeeds([{ name: "chicken", quantity: 200, unit: "g" }], []);
  assert(emptyKitchen.empty, "an empty fridge was treated as stocked");
  const short = assessNeeds([{ name: "chicken", quantity: 500, unit: "g" }], [{ name: "chicken breast", quantity: 200, unit: "g" }]);
  assert(short.lines[0]?.status === "short", "a shortage was missed");
  const enough = assessNeeds([{ name: "rice", quantity: 150, unit: "g" }], [{ name: "rice", quantity: 0.2, unit: "kg" }]);
  assert(enough.lines[0]?.status === "owned", "compatible units were not compared");
  const unclear = assessNeeds([{ name: "spinach", quantity: 80, unit: "g" }], [{ name: "spinach", quantity: null, unit: null }]);
  assert(unclear.lines[0]?.status === "unknown", "an unknown amount was treated as known");
  const emptySave = await executeTool("saveRecipe", { title: "Soup", steps: ["Boil water"] }, { user: other, deleted: false }, store);
  assert(emptySave.ok === false, "an empty fridge still produced a recipe");
  await executeTool("addIngredients", { items: [{ name: "chicken", quantity: 200, unit: "g" }] }, { user: alex, deleted: false }, store);
  const savedRecipe = await executeTool(
    "saveRecipe",
    { title: "Chicken", steps: ["Cook the chicken for 8 minutes"], ingredients: [{ name: "chicken", quantity: 50, unit: "g" }], servings: 1 },
    { user: alex, deleted: false },
    store,
  );
  assert(savedRecipe.ok === true && savedRecipe.linkReady === false, "a recipe link was invented without a public site");
  const token = alex.recipes.at(-1)?.shareToken ?? "";
  const firstDeduct = await deductRecipeIngredients(token, [{ name: "chicken", quantity: 50, unit: "g" }]);
  const secondDeduct = await deductRecipeIngredients(token, [{ name: "chicken", quantity: 50, unit: "g" }]);
  assert(firstDeduct.ok && firstDeduct.changed.length === 1, "the confirmed amount was not deducted");
  assert(secondDeduct.ok && secondDeduct.already === true, "the fridge was deducted twice");
  const reloaded = await store.getOrCreate("+12365550100");
  assert(reloaded.inventory.find((item) => item.name === "chicken")?.quantity === 150, "the remaining chicken was wrong");
  const untouched = await store.getOrCreate("+12365550199");
  assert(untouched.inventory.length === 0, "another user's fridge changed");

  console.log("self-check ok");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
