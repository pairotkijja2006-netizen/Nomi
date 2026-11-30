import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { CookExperience } from "@/components/recipe/CookExperience";
import { Mascot } from "@/components/Logo";
import { loadRecipePage } from "@/lib/recipe-store";

type Props = { params: Promise<{ token: string }>; searchParams: Promise<{ mode?: string }> };

export const metadata: Metadata = {
  title: "Recipe — Nomi",
  robots: { index: false, follow: false },
};

export const instant = false;

export default function RecipePage({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<main className="mx-auto flex min-h-dvh max-w-lg items-center justify-center px-6 text-center font-display text-3xl">Loading the recipe…</main>}>
      <RecipeBody params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function RecipeBody({ params, searchParams }: Props) {
  const { token } = await params;
  const { mode } = await searchParams;
  await connection();
  const link = await loadRecipePage(token);
  if (!link || link.recipe.steps.length === 0) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-lg flex-col items-center justify-center px-6 text-center">
        <Mascot className="h-28" />
        <h1 className="mt-4 font-display text-4xl">This recipe link does not work</h1>
        <p className="mt-3 text-lg text-cocoa-soft">It may have expired, or the address is missing a piece. Ask Nomi to send the recipe again.</p>
      </main>
    );
  }
  return (
    <main className="overflow-x-hidden">
      <CookExperience recipe={link.recipe} canDeduct={link.canDeduct && !link.alreadyDeducted} alreadyDeducted={link.alreadyDeducted} startMode={mode === "cook" ? "guided" : "full"} />
    </main>
  );
}
