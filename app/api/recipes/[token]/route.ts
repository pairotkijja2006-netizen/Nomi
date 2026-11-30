import { connection } from "next/server";
import { loadRecipePage } from "@/lib/recipe-store";

type Props = { params: Promise<{ token: string }> };

export const instant = false;

function noStore(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { "cache-control": "private, no-store" } });
}

export async function GET(_request: Request, { params }: Props) {
  await connection();
  const { token } = await params;
  try {
    const link = await loadRecipePage(token);
    if (!link) return noStore({ error: "This recipe link does not work. It may have expired, or the address is missing a piece. Ask Nomi to send the recipe again." }, 404);
    return noStore(link);
  } catch (error) {
    const message = error instanceof Error ? error.message : "The recipe database could not be reached.";
    return noStore({ error: message.slice(0, 300) }, 500);
  }
}
