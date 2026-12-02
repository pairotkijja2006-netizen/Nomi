import { addFeedback } from "@/lib/feedback-store";
import { isValidName, normalizeName } from "@/lib/name";

const RATE_LIMIT = 6;
const RATE_WINDOW_MS = 60_000;
const recentRequests = new Map<string, number[]>();

function isRateLimited(key: string) {
  const now = Date.now();
  const hits = (recentRequests.get(key) ?? []).filter((t) => now - t < RATE_WINDOW_MS);
  hits.push(now);
  recentRequests.set(key, hits);
  if (recentRequests.size > 5_000) recentRequests.clear();
  return hits.length > RATE_LIMIT;
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }

  if (typeof body.company === "string" && body.company.length > 0) {
    return Response.json({ ok: true }, { status: 201 });
  }

  const message = typeof body.message === "string" ? body.message.trim().replace(/\s+/g, " ") : "";
  const name = normalizeName(body.name);
  if (message.length < 2 || message.length > 1000) {
    return Response.json({ error: "Write a short note, up to 1000 characters." }, { status: 422 });
  }
  if (name && !isValidName(name)) {
    return Response.json({ error: "That name looks off." }, { status: 422 });
  }

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? request.headers.get("x-real-ip") ?? "unknown";
  if (isRateLimited(ip)) {
    return Response.json({ error: "Whoa, slow down chef! Please try again in a minute." }, { status: 429 });
  }

  try {
    await addFeedback({ message, name });
  } catch (error) {
    console.error("[feedback] failed to save", error);
    return Response.json({ error: "Something went wrong on our end. Please try again." }, { status: 500 });
  }

  return Response.json({ ok: true }, { status: 201 });
}
