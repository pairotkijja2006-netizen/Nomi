const MAX = 5_000;
const seen = new Set<string>();
const order: string[] = [];

/** Returns true the first time an inbound message id is observed. */
export function rememberMessage(id: string): boolean {
  if (seen.has(id)) return false;
  seen.add(id);
  order.push(id);
  if (order.length > MAX) {
    const expired = order.shift();
    if (expired) seen.delete(expired);
  }
  return true;
}
