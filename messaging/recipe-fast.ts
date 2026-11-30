import { getRecipeLink } from "../lib/recipe-store";
import { assessNeeds } from "../lib/quantities";
import { recipeUrl } from "../lib/recipe";
import { templates } from "./conversationTemplates";
import type { UserDoc } from "./domain";
import { isNo, isYes } from "./parse";
import { render } from "./render";
import { matchTemplate, RECIPE_TEMPLATES, type RecipeTemplate } from "./recipe-library";
import type { Store } from "./store";
import { executeTool } from "./tools";

function allergyConflict(template: RecipeTemplate, user: UserDoc): string | null {
  const names = template.ingredients.map((item) => item.name.toLowerCase());
  return user.dietary.allergies.find((allergy) => names.some((name) => name.includes(allergy.toLowerCase()) || allergy.toLowerCase().includes(name))) ?? null;
}

function savedMatch(user: UserDoc, template: RecipeTemplate): string | null {
  const existing = [...user.recipes].reverse().find((recipe) => recipe.title === template.title && recipe.shareToken);
  if (!existing?.shareToken) return null;
  const needs = assessNeeds(existing.ingredients, user.inventory.filter((item) => item.status !== "consumed" && item.quantity !== 0));
  if (needs.lines.some((line) => line.status === "missing" && !existing.ingredients.find((item) => item.name === line.name && item.optional))) return null;
  const view = recipeUrl(existing.shareToken, "view");
  const cook = recipeUrl(existing.shareToken, "cook");
  if (!view || !cook) return null;
  return completed(template, view, cook, needs.lines.filter((line) => line.status === "short").map((line) => line.name));
}

function completed(template: RecipeTemplate, view: string, cook: string, short: string[]): string {
  const summary = template.ingredients.map((item) => `${item.quantity} ${item.unit} ${item.name}`).join(", ");
  const body = render(templates.recipeCompleted, {
    recipeName: template.title,
    totalCookingTime: template.prepMinutes + template.cookMinutes,
    servings: template.servings,
    ingredientSummary: summary,
    viewRecipeUrl: view,
    guidedCookingUrl: cook,
  });
  return short.length > 0 ? `${body}\n\nYou are a little short on ${short.join(", ")}.` : body;
}

async function publish(user: UserDoc, template: RecipeTemplate, store: Store, optionalNames: string[]) {
  const started = Date.now();
  const ingredients = template.ingredients.map((item) => ({ ...item, optional: item.optional || optionalNames.includes(item.name) }));
  const result = await executeTool(
    "saveRecipe",
    {
      title: template.title,
      description: template.description,
      ingredients,
      steps: template.steps.map((step) => step.instruction),
      guidedSteps: template.steps.map((step) => ({
        title: step.title,
        instruction: step.instruction,
        timerSeconds: step.timerSeconds,
        tip: step.tip,
        ingredients: step.ingredients,
      })),
      equipment: template.equipment,
      prepMinutes: template.prepMinutes,
      cookMinutes: template.cookMinutes,
      minutes: template.prepMinutes + template.cookMinutes,
      servings: template.servings,
      difficulty: template.difficulty,
      substitutions: template.substitutions,
    },
    { user, deleted: false },
    store,
  );
  console.log(JSON.stringify({ event: "recipe-template", template: template.id, geminiCalls: 0, saveMs: Date.now() - started, ok: result.ok }));
  if (!result.ok) return templates.recipeFailed;
  const view = typeof result.viewUrl === "string" ? result.viewUrl : "";
  const cook = typeof result.cookUrl === "string" ? result.cookUrl : "";
  if (!view || !cook) return templates.recipeFailed;
  return completed(template, view, cook, []);
}

export async function finalizeRecipeReply(user: UserDoc, reply: string, beforeIds: Set<string>): Promise<string> {
  const created = [...user.recipes].reverse().find((recipe) => !beforeIds.has(recipe.id) && recipe.shareToken);
  if (created?.shareToken) {
    const stored = await getRecipeLink(created.shareToken);
    const view = recipeUrl(created.shareToken, "view");
    const cook = recipeUrl(created.shareToken, "cook");
    if (!stored || stored.recipe.steps.length === 0 || !view || !cook) return templates.recipeFailed;
    return render(templates.recipeCompleted, {
      recipeName: created.title,
      totalCookingTime: created.minutes ?? (created.prepMinutes ?? 0) + (created.cookMinutes ?? 0),
      servings: created.servings ?? 1,
      ingredientSummary: created.ingredients.map((item) => `${item.quantity ?? ""} ${item.unit ?? ""} ${item.name}`.trim()).join(", "),
      viewRecipeUrl: view,
      guidedCookingUrl: cook,
    });
  }
  if (/\/r\/[A-Za-z0-9_-]+/.test(reply)) return templates.recipeFailed;
  return reply;
}

export async function tryRecipe(user: UserDoc, text: string, store: Store): Promise<string | null> {
  const started = Date.now();
  if (user.pendingRecipe && isYes(text)) {
    const template = RECIPE_TEMPLATES.find((item) => item.id === user.pendingRecipe?.templateId) ?? null;
    user.pendingRecipe = null;
    if (!template) return templates.recipeCancelled;
    return publish(user, template, store, template.ingredients.filter((item) => !item.optional).map((item) => item.name));
  }
  if (user.pendingRecipe && isNo(text)) {
    user.pendingRecipe = null;
    await store.save(user);
    return templates.recipeCancelled;
  }
  const template = matchTemplate(text);
  if (!template) return null;
  const allergy = allergyConflict(template, user);
  if (allergy) return `I won't make ${template.title} because it uses ${allergy}. Want a different idea?`;
  const stock = user.inventory.filter((item) => item.status !== "consumed" && item.quantity !== 0);
  const assessed = assessNeeds(template.ingredients.filter((item) => !item.optional), stock);
  const missing = assessed.lines.filter((line) => line.status === "missing").map((line) => line.name);
  console.log(JSON.stringify({ event: "recipe-template-lookup", template: template.id, inventoryMs: Date.now() - started, geminiCalls: 0 }));
  if (missing.length > 0) {
    user.pendingRecipe = { templateId: template.id, missing };
    await store.save(user);
    return render(templates.recipeMissing, { recipeName: template.title, missingIngredients: missing.join(", ") });
  }
  const reused = savedMatch(user, template);
  if (reused) {
    console.log(JSON.stringify({ event: "recipe-reused", template: template.id, geminiCalls: 0, totalMs: Date.now() - started }));
    return reused;
  }
  return publish(user, template, store, []);
}

