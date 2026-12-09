import { LocaleSchema } from "../model/common";
import type { Project } from "../model/project";

/** Normalised language code ("RU" → "ru"), or undefined when it isn't a valid BCP 47 tag. */
export function localeCode(input: string): string | undefined {
  const [lang, ...rest] = input.trim().split(/[-_]/);
  const code = [lang?.toLowerCase(), ...rest].join("-");
  return LocaleSchema.safeParse(code).success ? code : undefined;
}

/** Adds a content language; false when the code is invalid or already there. */
export function addLocale(project: Project, input: string): boolean {
  const code = localeCode(input);
  if (!code || project.locales.includes(code)) return false;
  project.locales.push(code);
  return true;
}

/**
 * Removes a content language. The default one stays. Values already written
 * in that language stay in the cells, so adding it back restores them.
 */
export function removeLocale(project: Project, code: string): void {
  if (code === project.defaultLocale) return;
  project.locales = project.locales.filter((l) => l !== code);
  setFallbackFont(project, code, "");
}

export function setDefaultLocale(project: Project, code: string): void {
  if (project.locales.includes(code)) project.defaultLocale = code;
}

/** The language to show: the chosen one while the project has it, else the default. */
export function shownLocale(project: Project, chosen: string | null | undefined): string {
  return chosen && project.locales.includes(chosen) ? chosen : project.defaultLocale;
}

/** Font family used for a language's script; an empty name removes it. */
export function setFallbackFont(project: Project, code: string, family: string): void {
  const rest = Object.entries(project.fallbackFonts).filter(([l]) => l !== code);
  project.fallbackFonts = Object.fromEntries(family.trim() ? [...rest, [code, family]] : rest);
}
