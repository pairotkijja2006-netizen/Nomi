export type PantryItem = { name: string; quantity: number | null; unit: string | null };

export type NeedStatus = "owned" | "short" | "missing" | "optional" | "unknown";

export type NeedLine = {
  name: string;
  status: NeedStatus;
  need: string;
  have: string;
  note: string;
};

const MASS: Record<string, number> = { g: 1, gram: 1, grams: 1, kg: 1000, kilogram: 1000, kilograms: 1000 };
const VOLUME: Record<string, number> = {
  ml: 1,
  milliliter: 1,
  milliliters: 1,
  l: 1000,
  liter: 1000,
  liters: 1000,
  tsp: 5,
  teaspoon: 5,
  teaspoons: 5,
  tbsp: 15,
  tablespoon: 15,
  tablespoons: 15,
  cup: 240,
  cups: 240,
};

function unitKey(unit: string | null): string {
  return (unit ?? "").toLowerCase().replace(/\./g, "").trim();
}

function toBase(quantity: number, unit: string | null): { family: "mass" | "volume" | "count"; value: number } | null {
  const key = unitKey(unit);
  if (!key) return { family: "count", value: quantity };
  if (key in MASS) return { family: "mass", value: quantity * MASS[key] };
  if (key in VOLUME) return { family: "volume", value: quantity * VOLUME[key] };
  return { family: "count", value: quantity };
}

export function sameFood(left: string, right: string): boolean {
  const a = left.toLowerCase().trim();
  const b = right.toLowerCase().trim();
  if (!a || !b) return false;
  return a === b || (a.length >= 3 && b.includes(a)) || (b.length >= 3 && a.includes(b));
}

function label(quantity: number | null, unit: string | null): string {
  if (quantity === null) return "quantity unknown";
  return unit ? `${quantity} ${unit}` : String(quantity);
}

export function assessNeeds(
  needs: { name: string; quantity: number | null; unit: string | null; optional?: boolean }[],
  pantry: PantryItem[],
): { empty: boolean; lines: NeedLine[] } {
  const lines = needs.map((need) => {
    const owned = pantry.find((item) => sameFood(item.name, need.name));
    if (!owned) {
      return {
        name: need.name,
        status: need.optional ? "optional" : "missing",
        need: label(need.quantity, need.unit),
        have: "none",
        note: need.optional ? "Optional. It is not in the fridge." : "This is not in the fridge.",
      } satisfies NeedLine;
    }
    if (need.quantity === null || owned.quantity === null) {
      return {
        name: need.name,
        status: "unknown",
        need: label(need.quantity, need.unit),
        have: label(owned.quantity, owned.unit),
        note: "The amount on hand cannot be fully checked.",
      } satisfies NeedLine;
    }
    const required = toBase(need.quantity, need.unit);
    const available = toBase(owned.quantity, owned.unit);
    if (!required || !available || required.family !== available.family || (required.family === "count" && unitKey(need.unit) && unitKey(owned.unit) && unitKey(need.unit) !== unitKey(owned.unit))) {
      return {
        name: need.name,
        status: "unknown",
        need: label(need.quantity, need.unit),
        have: label(owned.quantity, owned.unit),
        note: "The units do not match, so the amount cannot be fully checked.",
      } satisfies NeedLine;
    }
    if (available.value + 0.001 >= required.value) {
      return {
        name: need.name,
        status: "owned",
        need: label(need.quantity, need.unit),
        have: label(owned.quantity, owned.unit),
        note: "There is enough.",
      } satisfies NeedLine;
    }
    return {
      name: need.name,
      status: "short",
      need: label(need.quantity, need.unit),
      have: label(owned.quantity, owned.unit),
      note: `There is ${label(owned.quantity, owned.unit)}, which is less than ${label(need.quantity, need.unit)}.`,
    } satisfies NeedLine;
  });
  return { empty: pantry.length === 0, lines };
}
