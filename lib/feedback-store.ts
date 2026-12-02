import { FieldValue } from "firebase-admin/firestore";
import { adminFirestore } from "./recipe-store";

export async function addFeedback(entry: { message: string; name: string }) {
  const db = await adminFirestore();
  await db.collection("feedback").add({
    message: entry.message,
    name: entry.name,
    createdAt: FieldValue.serverTimestamp(),
  });
}
