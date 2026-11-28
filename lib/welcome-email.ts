import nodemailer, { type Transporter } from "nodemailer";
import { site } from "./site";

let transporter: Transporter | null | undefined;

function getTransporter(): Transporter | null {
  if (transporter !== undefined) return transporter;

  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    transporter = null;
    return transporter;
  }

  const port = Number(SMTP_PORT ?? 465);
  transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure: port === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });
  return transporter;
}

function renderHtml() {
  const isPublicUrl = !/localhost|127\.0\.0\.1/.test(site.url);
  const mascot = isPublicUrl
    ? `<img src="${site.url}/nomi-mascot.png" width="88" alt="Nomi" style="display:block;margin:0 auto 20px;height:auto;" />`
    : "";

  return `<!doctype html>
<html>
  <body style="margin:0;padding:0;background:#FFFCF7;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FFFCF7;">
      <tr>
        <td align="center" style="padding:48px 20px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;font-family:'Nunito','Helvetica Neue',Arial,sans-serif;color:#59392E;text-align:center;">
            <tr>
              <td>
                ${mascot}
                <h1 style="margin:0 0 12px;font-size:28px;line-height:1.2;color:#59392E;">You're on the list!</h1>
                <p style="margin:0 0 24px;font-size:17px;line-height:1.6;color:#7A5B50;">
                  Nomi can't wait to cook with you. We'll send you an email as soon as your spot is ready.
                </p>
                <div style="margin:0 auto 28px;padding:20px 24px;border-radius:20px;background:#FFF3DA;text-align:left;font-size:15px;line-height:1.6;color:#59392E;">
                  <strong>What's cooking?</strong><br />
                  Nomi is an AI cooking companion that lives in your messages. Snap a photo of your grocery receipt and Nomi will track your ingredients, remind you before food goes bad, and suggest recipes you'll actually want to make.
                </div>
                <p style="margin:0;font-size:13px;line-height:1.6;color:#7A5B50;">
                  Made by students, for students. No spam, just good food.<br />
                  Don't want these emails? Just reply and we'll take you off the list.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

const TEXT = `You're on the list!

Nomi can't wait to cook with you. We'll send you an email as soon as your spot is ready.

Nomi is an AI cooking companion that lives in your messages. Snap a photo of your grocery receipt and Nomi will track your ingredients, remind you before food goes bad, and suggest recipes you'll actually want to make.

Made by students, for students. No spam, just good food.
Don't want these emails? Just reply and we'll take you off the list.`;

/** Sends the waitlist welcome email. Returns false when SMTP isn't configured. */
export async function sendWelcomeEmail(to: string): Promise<boolean> {
  const mailer = getTransporter();
  if (!mailer) {
    console.warn("[waitlist] SMTP is not configured; skipping welcome email.");
    return false;
  }

  await mailer.sendMail({
    from: process.env.EMAIL_FROM ?? `Nomi <${process.env.SMTP_USER}>`,
    replyTo: process.env.EMAIL_REPLY_TO || undefined,
    to,
    subject: "You're on the Nomi waitlist!",
    text: TEXT,
    html: renderHtml(),
  });
  return true;
}
