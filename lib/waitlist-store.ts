import { createHash } from "node:crypto";
import { doc, runTransaction, serverTimestamp } from "firebase/firestore/lite";
import { db } from "./firebase";

export type AddResult = "created" | "updated" | "exists";

export type WaitlistEntry = {
  name: string;
  /** Empty when the person skipped the optional email field. */
  email: string;
  phone: string;
};

const COLLECTION = "waitlist";

function hash(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

/**
 * Saves a signup keyed by phone number. A new number creates a record. The
 * same number again updates the name and, when one was typed, the email.
 * An older record that was keyed by email is updated in place too.
 */
export async function addToWaitlist(entry: WaitlistEntry): Promise<AddResult> {
  const phoneRef = doc(db, COLLECTION, hash(entry.phone));
  const legacyRef = entry.email
    ? doc(db, COLLECTION, hash(entry.email))
    : null;

  return runTransaction(db, async (tx) => {
    const byPhone = await tx.get(phoneRef);
    const legacy =
      legacyRef && legacyRef.path !== phoneRef.path
        ? await tx.get(legacyRef)
        : null;

    if (legacy?.exists()) {
      tx.update(legacyRef!, { name: entry.name, phone: entry.phone });
    }

    if (!byPhone.exists()) {
      tx.set(phoneRef, {
        name: entry.name,
        email: entry.email,
        phone: entry.phone,
        createdAt: serverTimestamp(),
      });
      return "created";
    }

    const saved = byPhone.data() as { name?: string; email?: string };
    const unchanged =
      saved.name === entry.name &&
      (entry.email === "" || saved.email === entry.email);
    if (!unchanged) {
      tx.update(phoneRef, {
        name: entry.name,
        ...(entry.email ? { email: entry.email } : {}),
      });
    }
    return !unchanged || legacy?.exists() ? "updated" : "exists";
  });
}
