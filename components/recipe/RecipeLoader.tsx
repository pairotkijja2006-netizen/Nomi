"use client";

import { useEffect, useState } from "react";
import { Mascot } from "@/components/Logo";
import type { PublicRecipe } from "@/lib/recipe";
import { CookExperience } from "@/components/recipe/CookExperience";

type Loaded = { recipe: PublicRecipe; canDeduct: boolean; alreadyDeducted: boolean };

export function RecipeLoader({ token, startMode }: { token: string; startMode: "full" | "guided" }) {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancel = false;
    fetch(`/api/recipes/${token}`, { cache: "no-store" })
      .then(async (response) => {
        const body = (await response.json()) as Loaded & { error?: string };
        if (!response.ok) throw new Error(body.error || "This recipe link does not work.");
        if (!cancel) setLoaded(body);
      })
      .catch((reason: unknown) => {
        if (!cancel) setError(reason instanceof Error ? reason.message : "This recipe link does not work.");
      });
    return () => {
      cancel = true;
    };
  }, [token]);

  if (error) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-lg flex-col items-center justify-center px-6 text-center">
        <Mascot className="h-28" />
        <h1 className="mt-4 font-display text-4xl">This recipe link does not work</h1>
        <p className="mt-3 text-lg text-cocoa-soft">{error}</p>
      </main>
    );
  }
  if (!loaded) {
    return <main className="mx-auto flex min-h-dvh max-w-lg items-center justify-center px-6 text-center font-display text-3xl">Loading the recipe…</main>;
  }
  return <CookExperience recipe={loaded.recipe} canDeduct={loaded.canDeduct && !loaded.alreadyDeducted} alreadyDeducted={loaded.alreadyDeducted} startMode={startMode} />;
}
