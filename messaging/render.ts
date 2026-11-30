/** Fills {{placeholders}} from saved profile data or a confirmed tool result. */
export function render(template: string, values: Record<string, string | number | null | undefined>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => {
    const value = values[key];
    if (value === null || value === undefined || value === "") {
      if (key === "name") return "";
      if (key === "unit") return "";
      return "";
    }
    return String(value);
  }).replace(/  +/g, " ").replace(/Hey!/g, "Hey!");
}

export function displayName(name: string | null | undefined): string {
  return name?.trim() ? name.trim() : "friend";
}
