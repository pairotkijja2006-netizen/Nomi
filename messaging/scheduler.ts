import { expiringItems } from "./tools";
import { isQuietHour, localDate, userZone, type Reminder, type UserDoc } from "./domain";
import { hasConsent } from "./consent";
import { generateJson, jsonObject, ModelError } from "./gemini";
import { PROACTIVE_PROMPT } from "./prompts/proactive";
import type { Store } from "./store";
import { Type } from "@google/genai";

export type Delivery = "send" | "wait" | "skip";

export function reminderDecision(reminder: Reminder, user: UserDoc, now: Date, consented: boolean): Delivery {
  if (reminder.status !== "scheduled") return "skip";
  if (Date.parse(reminder.runAt) > now.getTime()) return "wait";
  if (!consented) return "wait";
  if (!reminder.explicit && user.notifications.enabled !== true) return "skip";
  if (reminder.explicit && user.notifications.enabled === false) return "skip";
  if (reminder.respectQuietHours && isQuietHour(now, userZone(user), user.notifications.quietHours)) return "wait";
  return "send";
}

type Sender = { send(senderId: string, text: string): Promise<void> };

async function deliverDue(user: UserDoc, store: Store, sender: Sender, now: Date) {
  const consented = hasConsent(user.senderId);
  let changed = false;
  for (const reminder of user.reminders) {
    const decision = reminderDecision(reminder, user, now, consented);
    if (decision === "skip" && reminder.status === "scheduled" && Date.parse(reminder.runAt) <= now.getTime()) {
      reminder.status = "skipped";
      changed = true;
      continue;
    }
    if (decision !== "send") continue;
    try {
      await sender.send(user.senderId, reminder.text);
      reminder.status = "sent";
      changed = true;
    } catch (error) {
      console.error(`[nomi] reminder ${reminder.id} was not delivered`, error);
    }
  }
  if (changed) await store.save(user);
}

async function scanExpiration(user: UserDoc, store: Store, sender: Sender, now: Date) {
  if (!hasConsent(user.senderId)) return;
  if (user.notifications.enabled !== true || user.notifications.expirationReminders === false) return;
  const zone = userZone(user);
  if (isQuietHour(now, zone, user.notifications.quietHours)) return;
  const today = localDate(now, zone);
  if (user.lastExpirationCheckOn === today) return;
  const soon = expiringItems(user, 3, today);
  if (soon.length === 0) {
    user.lastExpirationCheckOn = today;
    await store.save(user);
    return;
  }
  try {
    const recent = user.reminders.filter((item) => item.status === "sent").slice(-3).map((item) => item.text);
    const parsed = await generateJson(
      PROACTIVE_PROMPT,
      JSON.stringify({
        inventory: soon.map((item) => ({
          name: item.name,
          quantity: item.quantity,
          unit: item.unit,
          expiresOn: item.expiresOn,
          estimate: item.shelfLifeIsEstimate,
        })),
        allergies: user.dietary.allergies,
        restrictions: user.dietary.restrictions,
        recentReminders: recent,
        today,
      }),
      jsonObject({
        send: { type: Type.BOOLEAN },
        reason: { type: Type.STRING },
        message: { type: Type.STRING, nullable: true },
      }, ["send", "reason"]),
    );
    user.lastExpirationCheckOn = today;
    const decision = parsed && typeof parsed === "object" ? (parsed as { send?: unknown; message?: unknown }) : null;
    if (decision?.send === true && typeof decision.message === "string" && decision.message.trim()) {
      await sender.send(user.senderId, decision.message.trim());
    }
    await store.save(user);
  } catch (error) {
    if (error instanceof ModelError) console.error("[nomi] expiration check skipped", error.message);
    else console.error("[nomi] expiration check skipped", error);
  }
}

export async function runScheduler(store: Store, sender: Sender, now = new Date()) {
  const users = await store.listUsers();
  for (const user of users) {
    await deliverDue(user, store, sender, now);
    await scanExpiration(user, store, sender, now);
  }
}

export async function deliverCookNotices(store: Store, sender: Sender) {
  const users = await store.listUsers();
  for (const user of users) {
    if (!user.cookNotice?.text) continue;
    try {
      await sender.send(user.senderId, user.cookNotice.text);
      user.cookNotice = null;
      await store.save(user);
    } catch (error) {
      console.error("[nomi] cook notice was not delivered", error instanceof Error ? error.message : error);
    }
  }
}

export function startScheduler(store: Store, sender: Sender) {
  const interval = Number(process.env.NOMI_SCHEDULER_MS || 300_000);
  const tick = () => {
    void runScheduler(store, sender).catch((error) => console.error("[nomi] scheduler", error));
  };
  const timer = setInterval(tick, Number.isFinite(interval) && interval >= 10_000 ? interval : 300_000);
  const notices = setInterval(() => {
    void deliverCookNotices(store, sender).catch((error) => console.error("[nomi] cook notice", error));
  }, 15_000);
  notices.unref?.();
  timer.unref?.();
}
