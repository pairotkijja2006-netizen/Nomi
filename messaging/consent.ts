import fs from "node:fs";
import path from "node:path";

const file = path.join(process.cwd(), "data", "imessage-consent.json");

function read(): Set<string> {
  try {
    const parsed = JSON.parse(fs.readFileSync(file, "utf8")) as unknown;
    return new Set(Array.isArray(parsed) ? parsed.filter((id) => typeof id === "string") : []);
  } catch {
    return new Set();
  }
}

/** People who have already texted Nomi. Proactive messages are limited to this set. */
export function hasConsent(senderId: string): boolean {
  return read().has(senderId);
}

export function recordConsent(senderId: string) {
  const ids = read();
  if (ids.has(senderId)) return;
  ids.add(senderId);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify([...ids], null, 2));
}
