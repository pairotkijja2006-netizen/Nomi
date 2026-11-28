import { countryById } from "./countries";

/**
 * Joins a selected country code with the number the person typed.
 * A trunk prefix (leading 0) is dropped, and a repeated country code is removed.
 */
export function combinePhone(countryId: unknown, local: unknown): string {
  const country = countryById(countryId);
  if (!country || typeof local !== "string") return "";

  let digits = local.trim().replace(/\D/g, "").replace(/^0+/, "");
  if (digits.startsWith(country.dial) && digits.length - country.dial.length >= 6) {
    digits = digits.slice(country.dial.length);
  }
  return `+${country.dial}${digits}`;
}

export function isValidPhone(phone: string): boolean {
  return /^\+[1-9]\d{7,14}$/.test(phone);
}
