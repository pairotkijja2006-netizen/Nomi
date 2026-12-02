import fs from "node:fs";
import path from "node:path";
import { templates } from "../messaging/conversationTemplates";
import type { Recipe } from "../messaging/domain";
import { render } from "../messaging/render";
import { assessNeeds, sameFood, type PantryItem } from "./quantities";
import { extractTimerSeconds, type PublicRecipe, type RecipeIngredient, recipeUrl } from "./recipe";

export type RecipeLink = {
  token: string;
  userId: string;
  recipe: PublicRecipe;
  createdAt: string;
  deductedAt?: string | null;
};

function dataDir(): string {
  return process.env.NOMI_DATA_DIR || path.join(process.cwd(), "data");
}

function filePath(): string {
  return path.join(dataDir(), "recipe-links.json");
}

function storesRemotely(): boolean {
  return !process.env.NOMI_DATA_DIR && Boolean(process.env.FIREBASE_SERVICE_ACCOUNT || process.env.FIREBASE_SERVICE_ACCOUNT_PATH);
}

function restoreNewlines(value: string): string {
  return value.replace(/\\n/g, "\n").replace(/\\r/g, "");
}

function normalizePrivateKey(value: string): string {
  let pem = restoreNewlines(value).trim();
  if ((pem.startsWith('"') && pem.endsWith('"')) || (pem.startsWith("'") && pem.endsWith("'"))) pem = restoreNewlines(pem.slice(1, -1)).trim();
  const match = pem.match(/-----BEGIN ([A-Z0-9 ]+)-----([\s\S]*?)-----END \1-----/);
  if (!match) return pem;
  const body = match[2].replace(/[^A-Za-z0-9+/=]/g, "");
  const lines = body.match(/.{1,64}/g) ?? [];
  return `-----BEGIN ${match[1]}-----\n${lines.join("\n")}\n-----END ${match[1]}-----\n`;
}

function serviceAccount(): Record<string, unknown> | null {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT?.trim();
  if (!raw) return null;
  let text = raw;
  if ((text.startsWith('"') && text.endsWith('"')) || (text.startsWith("'") && text.endsWith("'"))) text = text.slice(1, -1);
  const attempts = [text, restoreNewlines(text), text.replace(/\\"/g, '"').replace(/\\\\/g, "\\")];
  for (const attempt of attempts) {
    try {
      const parsed = JSON.parse(attempt) as Record<string, unknown>;
      if (typeof parsed.private_key === "string") parsed.private_key = normalizePrivateKey(parsed.private_key);
      return parsed;
    } catch {
      try {
        const parsed = JSON.parse(attempt.replace(/\r?\n/g, "\\n")) as Record<string, unknown>;
        if (typeof parsed.private_key === "string") parsed.private_key = normalizePrivateKey(parsed.private_key);
        return parsed;
      } catch {
        // Try the next form of the same value.
      }
    }
  }
  throw new Error("The Firebase login on the website could not be read.");
}

function readFileLinks(): Record<string, RecipeLink> {
  try {
    const parsed = JSON.parse(fs.readFileSync(filePath(), "utf8")) as { links?: Record<string, RecipeLink> };
    return parsed.links ?? {};
  } catch {
    return {};
  }
}

function writeFileLink(link: RecipeLink) {
  const links = readFileLinks();
  links[link.token] = link;
  fs.mkdirSync(dataDir(), { recursive: true });
  fs.writeFileSync(filePath(), JSON.stringify({ links }));
}

export async function adminFirestore() {
  const { cert, getApps, initializeApp } = await import("firebase-admin/app");
  const { getFirestore } = await import("firebase-admin/firestore");
  if (!getApps().length) {
    const parsed = serviceAccount();
    const credential = parsed ? cert(parsed as Parameters<typeof cert>[0]) : cert(process.env.FIREBASE_SERVICE_ACCOUNT_PATH as string);
    initializeApp({ credential });
  }
  return getFirestore();
}

async function firestore() {
  return adminFirestore();
}

export function toPublicRecipe(recipe: Recipe, usesInventory: boolean): PublicRecipe {
  const steps = recipe.structuredSteps?.length
    ? recipe.structuredSteps
    : (recipe.steps ?? []).map((text, index) => {
        const titled = text.split(/\s+[—–-]\s+/, 2);
        const hasTitle = titled.length === 2 && titled[0].length <= 48;
        return {
          id: `${recipe.id}-${index}`,
          title: hasTitle ? titled[0] : `Step ${index + 1}`,
          instruction: hasTitle ? titled[1] : text,
          ingredients: [] as RecipeIngredient[],
          timerSeconds: extractTimerSeconds(text),
          tip: null,
        };
      });
  return {
    id: recipe.id,
    token: recipe.shareToken || "",
    title: recipe.title,
    description: recipe.description ?? null,
    imageUrl: recipe.imageUrl ?? null,
    prepMinutes: recipe.prepMinutes ?? null,
    cookMinutes: recipe.cookMinutes ?? null,
    minutes: recipe.minutes,
    servings: recipe.servings && recipe.servings > 0 ? recipe.servings : 1,
    difficulty: recipe.difficulty ?? null,
    ingredients: recipe.ingredients.map((item) => ({ name: item.name, quantity: item.quantity, unit: item.unit })),
    equipment: recipe.equipment ?? [],
    steps,
    usesInventory,
    substitutions: recipe.substitutions ?? null,
  };
}

export async function publishRecipeLink(link: RecipeLink): Promise<string | null> {
  link.recipe.token = link.token;
  if (!link.recipe.title || link.recipe.steps.length === 0) return null;
  const saved = JSON.parse(JSON.stringify(link)) as RecipeLink;
  try {
    if (storesRemotely()) {
      const db = await firestore();
      const ref = db.collection("recipeLinks").doc(link.token);
      await ref.set(saved);
      const written = await ref.get();
      const steps = (written.data()?.recipe as { steps?: unknown[] } | undefined)?.steps?.length ?? 0;
      if (!written.exists || steps === 0) return null;
    } else {
      writeFileLink(saved);
      const written = readFileLinks()[link.token];
      if (!written || written.recipe.steps.length === 0) return null;
    }
    return recipeUrl(link.token, "view");
  } catch (error) {
    console.error("[nomi] recipe link", error instanceof Error ? error.message : error);
    return null;
  }
}

export async function getRecipeLink(token: string): Promise<RecipeLink | null> {
  if (!/^[A-Za-z0-9_-]{16,80}$/.test(token)) return null;
  try {
    if (storesRemotely()) {
      const db = await firestore();
      const snap = await db.collection("recipeLinks").doc(token).get();
      return snap.exists ? (snap.data() as RecipeLink) : null;
    }
    if (process.env.VERCEL) throw new Error("Firebase is not configured on the website.");
    return readFileLinks()[token] ?? null;
  } catch (error) {
    if (error instanceof Error && /Firebase|could not be read/.test(error.message)) throw error;
    console.error("[nomi] recipe lookup", error instanceof Error ? error.message : error);
    throw new Error(error instanceof Error ? error.message : "The recipe database could not be reached.");
  }
}

type Stock = PantryItem & { status?: string; expiresOn?: string | null };

function fridgeLines(inventory: Stock[]): string {
  const rows = inventory.filter((item) => item.status !== "consumed" && item.quantity !== 0);
  if (rows.length === 0) return "Your fridge is empty.";
  return rows.map((item) => {
    const soon = item.expiresOn ? Date.parse(item.expiresOn) - Date.now() < 2 * 24 * 60 * 60 * 1000 : false;
    return `${soon ? "Use soon: " : ""}${item.name}: ${item.quantity ?? "unknown"} ${item.unit ?? ""}${item.expiresOn ? ` until ${item.expiresOn}` : ""}`.trim();
  }).join("\n");
}

function cookText(name: string | null, recipeName: string, consumed: string, inventory: Stock[]): string {
  return render(templates.cookComplete, {
    name: name || "friend",
    recipeName,
    consumedIngredients: consumed || "the ingredients in the recipe",
    remainingInventory: fridgeLines(inventory),
  });
}

async function loadStock(userId: string): Promise<Stock[]> {
  if (!storesRemotely()) {
    const store = JSON.parse(fs.readFileSync(path.join(dataDir(), "nomi-store.json"), "utf8")) as { users?: Record<string, { inventory?: Stock[] }> };
    return store.users?.[userId]?.inventory ?? [];
  }
  const db = await firestore();
  const snap = await db.collection("users").doc(userId).get();
  return (snap.data()?.inventory ?? []) as Stock[];
}

export async function loadRecipePage(token: string): Promise<{ recipe: PublicRecipe; canDeduct: boolean; alreadyDeducted: boolean } | null> {
  const link = await getRecipeLink(token);
  if (!link || link.recipe.steps.length === 0) return null;
  let lines = link.recipe.availability ?? [];
  try {
    const stock = (await loadStock(link.userId)).filter((item) => item.status !== "consumed" && item.quantity !== 0);
    lines = assessNeeds(link.recipe.ingredients, stock).lines;
  } catch {
    lines = link.recipe.availability ?? [];
  }
  return {
    recipe: { ...link.recipe, availability: lines },
    canDeduct: lines.some((line) => line.status === "owned" || line.status === "short" || line.status === "unknown"),
    alreadyDeducted: Boolean(link.deductedAt),
  };
}

export async function deductRecipeIngredients(
  token: string,
  uses: { name: string; quantity: number | null; unit: string | null }[],
): Promise<{ ok: true; changed: string[]; already?: boolean; queued?: boolean } | { ok: false; error: string }> {
  const link = await getRecipeLink(token);
  if (!link) return { ok: false, error: "This recipe link does not work anymore." };
  if (link.deductedAt) return { ok: true, changed: [], already: true, queued: false };
  const changed: string[] = [];
  const apply = (inventory: (Stock & { updatedAt?: string })[]) => {
    for (const used of uses) {
      if (used.quantity === null || used.quantity <= 0) continue;
      const owned = inventory.find((item) => item.status !== "consumed" && sameFood(item.name, used.name));
      if (!owned || owned.quantity === null) continue;
      if (owned.unit && used.unit && owned.unit.toLowerCase() !== used.unit.toLowerCase()) continue;
      owned.quantity = Math.max(0, Math.round((owned.quantity - used.quantity) * 100) / 100);
      owned.updatedAt = new Date().toISOString();
      if (owned.quantity === 0) owned.status = "consumed";
      changed.push(owned.name);
    }
  };
  const stamp = new Date().toISOString();
  try {
    if (!storesRemotely()) {
      const file = path.join(dataDir(), "nomi-store.json");
      const store = JSON.parse(fs.readFileSync(file, "utf8")) as { users?: Record<string, { inventory?: Stock[] }> };
      const user = store.users?.[link.userId];
      if (!user) return { ok: false, error: "I could not find the fridge for this recipe." };
      const record = user as { inventory?: Stock[]; profile?: { preferredName?: string | null }; cookNotice?: { text: string } | null };
      apply(record.inventory ?? []);
      const consumed = uses.filter((item) => item.quantity && item.quantity > 0).map((item) => `${item.name}: ${item.quantity} ${item.unit ?? ""}`.trim()).join("\n");
      record.cookNotice = { text: cookText(record.profile?.preferredName ?? null, link.recipe.title, consumed, record.inventory ?? []) };
      fs.writeFileSync(file, JSON.stringify(store));
      writeFileLink({ ...link, deductedAt: stamp });
      return { ok: true, changed, queued: true };
    }
    const db = await firestore();
    const userRef = db.collection("users").doc(link.userId);
    const linkRef = db.collection("recipeLinks").doc(token);
    let already = false;
    await db.runTransaction(async (tx) => {
      const current = await tx.get(linkRef);
      if (current.data()?.deductedAt) {
        already = true;
        return;
      }
      const userSnap = await tx.get(userRef);
      const data = userSnap.data() ?? {};
      const inventory = (data.inventory ?? []) as Stock[];
      apply(inventory);
      const consumed = uses.filter((item) => item.quantity && item.quantity > 0).map((item) => `${item.name}: ${item.quantity} ${item.unit ?? ""}`.trim()).join("\n");
      const name = (data.profile as { preferredName?: string | null } | undefined)?.preferredName ?? null;
      tx.set(userRef, { inventory, cookNotice: { text: cookText(name, link.recipe.title, consumed, inventory) }, updatedAt: stamp }, { merge: true });
      tx.set(linkRef, { deductedAt: stamp }, { merge: true });
    });
    return { ok: true, changed: already ? [] : changed, already, queued: !already };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "I could not update the fridge." };
  }
}
