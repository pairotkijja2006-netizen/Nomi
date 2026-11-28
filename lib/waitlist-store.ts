import { createHash } from "node:crypto";
import {
  doc,
  runTransaction,
  serverTimestamp,
} from "firebase/firestore/lite";
import { db } from "./firebase";

export type AddResult = "created" | "exists";

const COLLECTION = "waitlist";

/**
 * Saves an already-normalized email to Firestore. The document ID is a hash of
 * the email, so each address can only ever be stored once.
 */
export async function addToWaitlist(email: string): Promise<AddResult> {
  const id = createHash("sha256").update(email).digest("hex");
  const ref = doc(db, COLLECTION, id);

  return runTransaction(db, async (tx) => {
    const existing = await tx.get(ref);
    if (existing.exists()) return "exists";
    tx.set(ref, { email, createdAt: serverTimestamp() });
    return "created";
  });
}
