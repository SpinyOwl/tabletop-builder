export type Locale = "ru" | "en";

export const LOCALES: readonly Locale[] = ["ru", "en"];

export type Vars = Record<string, string | number>;

/** Fills {name} placeholders; unknown names stay as written. */
export function format(template: string, vars?: Vars): string {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}

/** One area's messages; English must have exactly the Russian keys. */
export function defineMessages<const R extends Record<string, string>>(
  ru: R,
  en: Record<keyof R, string>,
): { ru: R; en: Record<keyof R, string> } {
  return { ru, en };
}
