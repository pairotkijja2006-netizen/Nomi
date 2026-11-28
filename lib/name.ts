export function normalizeName(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.trim().replace(/\s+/g, " ");
}

export function isValidName(name: string): boolean {
  return name.length >= 1 && name.length <= 80 && /^[\p{L}][\p{L} .'-]*$/u.test(name);
}
