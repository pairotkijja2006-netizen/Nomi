import { createHash } from "node:crypto";
import { doc, runTransaction, serverTimestamp } from "firebase/firestore/lite";
import { db } from "./firebase";

export type AddResult = "created" | "exists";

export type WaitlistEntry = {
  name: string;
  email: string;
  phone: string;
};

const COLLECTION = "waitlist";
const PHONES = "waitlistPhones";

function hash(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

/**
 * Saves a signup to Firestore. The document ID is a hash of the email, and a
 * second document is keyed by the phone number, so neither can be used twice.
 */
export async function addToWaitlist(entry: WaitlistEntry): Promise<AddResult> {
  const emailRef = doc(db, COLLECTION, hash(entry.email));
  const phoneRef = doc(db, PHONES, hash(entry.phone));

  return runTransaction(db, async (tx) => {
    const [byEmail, byPhone] = await Promise.all([
      tx.get(emailRef),
      tx.get(phoneRef),
    ]);
    if (byEmail.exists() || byPhone.exists()) return "exists";

    tx.set(emailRef, {
      name: entry.name,
      email: entry.email,
      phone: entry.phone,
      createdAt: serverTimestamp(),
    });
    tx.set(phoneRef, { email: entry.email });
    return "created";
  });
}
