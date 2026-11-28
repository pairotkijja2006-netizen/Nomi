import { after } from "next/server";
import { isValidEmail, normalizeEmail } from "@/lib/email";
import { isValidName, normalizeName } from "@/lib/name";
import { combinePhone, isValidPhone } from "@/lib/phone";
import { addToWaitlist } from "@/lib/waitlist-store";
import { sendWelcomeEmail } from "@/lib/welcome-email";
import { sendWelcomeText } from "@/lib/welcome-text";

const RATE_LIMIT = 8;
const RATE_WINDOW_MS = 60_000;
const recentRequests = new Map<string, number[]>();

function isRateLimited(key: string) {
  const now = Date.now();
  const hits = (recentRequests.get(key) ?? []).filter(
    (t) => now - t < RATE_WINDOW_MS,
  );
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

  // Honeypot: real visitors never fill the hidden "company" field.
  if (typeof body.company === "string" && body.company.length > 0) {
    return Response.json({ ok: true, alreadyJoined: false }, { status: 201 });
  }

  const name = normalizeName(body.name);
  const email = normalizeEmail(body.email);
  const phone = combinePhone(body.country, body.phone);
  if (!isValidName(name)) {
    return Response.json(
      { error: "Please enter your name." },
      { status: 422 },
    );
  }
  if (email && !isValidEmail(email)) {
    return Response.json(
      { error: "Hmm, that email doesn't look quite right." },
      { status: 422 },
    );
  }
  if (!isValidPhone(phone)) {
    return Response.json(
      { error: "Please enter a valid phone number." },
      { status: 422 },
    );
  }

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    request.headers.get("x-real-ip") ??
    "unknown";
  if (isRateLimited(ip)) {
    return Response.json(
      { error: "Whoa, slow down chef! Please try again in a minute." },
      { status: 429 },
    );
  }

  let result;
  try {
    result = await addToWaitlist({ name, email, phone });
  } catch (error) {
    console.error("[waitlist] failed to save email", error);
    return Response.json(
      { error: "Something went wrong on our end. Please try again." },
      { status: 500 },
    );
  }

  if (result === "created") {
    after(async () => {
      try {
        await sendWelcomeText(phone);
      } catch (error) {
        console.error("[waitlist] failed to send text message", error);
      }
      if (!email) return;
      try {
        await sendWelcomeEmail(email);
      } catch (error) {
        console.error("[waitlist] failed to send welcome email", error);
      }
    });
  }

  return Response.json(
    { ok: true, alreadyJoined: result === "exists" },
    { status: result === "created" ? 201 : 200 },
  );
}
