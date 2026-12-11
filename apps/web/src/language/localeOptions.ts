import { translationProgress, type Project } from "@ttb/core";
import { languageName } from "../i18n/languageName";

/** From this many languages the tool bar shows one picker instead of a button each. */
export const PICKER_FROM = 4;
/** From this many languages the picker gets a search field. */
export const SEARCH_FROM = 9;

export interface LocaleOption {
  code: string;
  name: string;
  /** Share of the project's text translated, 0–100; undefined for the default language. */
  percent?: number;
  progress?: { done: number; total: number };
}

function percentOf(done: number, total: number): number {
  return total === 0 ? 100 : Math.floor((done / total) * 100);
}

/** The picker's rows: every project language with its name and how much is translated. */
export function localeOptions(
  locales: readonly string[],
  project: Project | null,
  uiLocale: string,
): LocaleOption[] {
  return locales.map((code) => {
    const option = { code, name: languageName(code, uiLocale) };
    if (!project || code === project.defaultLocale) return option;
    const progress = translationProgress(project, code);
    return { ...option, progress, percent: percentOf(progress.done, progress.total) };
  });
}

/** Rows whose code or name contains the query, ignoring case. */
export function matchingOptions(options: LocaleOption[], query: string): LocaleOption[] {
  const q = query.trim().toLowerCase();
  if (!q) return options;
  return options.filter(
    (o) => o.code.toLowerCase().includes(q) || o.name.toLowerCase().includes(q),
  );
}
