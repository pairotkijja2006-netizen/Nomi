import { connection } from "next/server";
import { deductRecipeIngredients } from "@/lib/recipe-store";

type Props = { params: Promise<{ token: string }> };

export async function POST(_request: Request, { params }: Props) {
  await connection();
  const { token } = await params;
  const body = (await _request.json().catch(() => ({}))) as { items?: { name?: string; quantity?: number; unit?: string | null }[] };
  const items = Array.isArray(body.items)
    ? body.items.flatMap((item) => {
        const name = typeof item.name === "string" ? item.name : "";
        if (!name) return [];
        return [{ name, quantity: typeof item.quantity === "number" ? item.quantity : null, unit: typeof item.unit === "string" ? item.unit : null }];
      })
    : [];
  const result = await deductRecipeIngredients(token, items);
  if (!result.ok) return Response.json(result, { status: 404 });
  return Response.json(result);
}
