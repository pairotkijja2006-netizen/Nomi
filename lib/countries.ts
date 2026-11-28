export type Country = {
  id: string;
  name: string;
  dial: string;
};

/** Canada and the US stay first; the rest are alphabetical. */
export const COUNTRIES: Country[] = [
  { id: "CA", name: "Canada", dial: "1" },
  { id: "US", name: "United States", dial: "1" },
  { id: "AU", name: "Australia", dial: "61" },
  { id: "BR", name: "Brazil", dial: "55" },
  { id: "CN", name: "China", dial: "86" },
  { id: "FR", name: "France", dial: "33" },
  { id: "DE", name: "Germany", dial: "49" },
  { id: "HK", name: "Hong Kong", dial: "852" },
  { id: "IN", name: "India", dial: "91" },
  { id: "ID", name: "Indonesia", dial: "62" },
  { id: "IE", name: "Ireland", dial: "353" },
  { id: "IT", name: "Italy", dial: "39" },
  { id: "JP", name: "Japan", dial: "81" },
  { id: "MY", name: "Malaysia", dial: "60" },
  { id: "MX", name: "Mexico", dial: "52" },
  { id: "NL", name: "Netherlands", dial: "31" },
  { id: "NZ", name: "New Zealand", dial: "64" },
  { id: "NG", name: "Nigeria", dial: "234" },
  { id: "PH", name: "Philippines", dial: "63" },
  { id: "SG", name: "Singapore", dial: "65" },
  { id: "KR", name: "South Korea", dial: "82" },
  { id: "ES", name: "Spain", dial: "34" },
  { id: "SE", name: "Sweden", dial: "46" },
  { id: "TW", name: "Taiwan", dial: "886" },
  { id: "GB", name: "United Kingdom", dial: "44" },
  { id: "VN", name: "Vietnam", dial: "84" },
];

export const DEFAULT_COUNTRY_ID = "CA";

export function countryById(id: unknown): Country | undefined {
  if (typeof id !== "string") return undefined;
  return COUNTRIES.find((country) => country.id === id);
}
