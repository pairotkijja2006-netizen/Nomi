import type { Metadata } from "next";
import { RecipeLoader } from "@/components/recipe/RecipeLoader";

type Props = { params: Promise<{ token: string }>; searchParams: Promise<{ mode?: string }> };

export const metadata: Metadata = {
  title: "Recipe — Nomi",
  robots: { index: false, follow: false },
};

export const instant = false;

export default async function RecipePage({ params, searchParams }: Props) {
  const { token } = await params;
  const { mode } = await searchParams;
  return (
    <main className="overflow-x-hidden">
      <RecipeLoader token={token} startMode={mode === "cook" ? "guided" : "full"} />
    </main>
  );
}
