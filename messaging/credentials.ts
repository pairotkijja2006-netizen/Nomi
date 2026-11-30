import "dotenv/config";

/** Stable Spectrum docs use SPECTRUM_PROJECT_ID. PROJECT_ID is accepted as an alias. */
export function spectrumCredentials(): { projectId: string; projectSecret: string } {
  const projectId = process.env.SPECTRUM_PROJECT_ID || process.env.PROJECT_ID;
  const projectSecret = process.env.SPECTRUM_PROJECT_SECRET || process.env.PROJECT_SECRET;
  if (!projectId || !projectSecret) {
    throw new Error(
      "Set SPECTRUM_PROJECT_ID and SPECTRUM_PROJECT_SECRET in .env before starting Nomi.",
    );
  }
  return { projectId, projectSecret };
}
