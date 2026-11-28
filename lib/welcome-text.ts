const MESSAGE =
  "You're on the Nomi waitlist. Nomi can't wait to cook with you. We'll text you when your spot is ready.";

/** Texts the signup confirmation. Returns false when Twilio isn't configured. */
export async function sendWelcomeText(to: string): Promise<boolean> {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_PHONE_NUMBER;
  if (!sid || !token || !from) {
    console.warn("[waitlist] Twilio is not configured; skipping text message.");
    return false;
  }

  const body = new URLSearchParams({ To: to, From: from, Body: MESSAGE });
  const response = await fetch(
    `https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`,
    {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString("base64")}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body,
    },
  );

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`Twilio responded ${response.status}: ${detail}`);
  }
  return true;
}
