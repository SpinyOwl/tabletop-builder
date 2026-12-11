import type { Table } from "../model/data";
import type { Project } from "../model/project";
import { isBlank } from "./localize";

export interface TranslationProgress {
  /** Translatable cells with text in the default language. */
  total: number;
  /** Those of them that also have text in the language asked about. */
  done: number;
}

function progressIn(table: Table, locale: string, source: string): TranslationProgress {
  let total = 0;
  let done = 0;
  for (const column of table.columns.filter((c) => c.translatable)) {
    for (const row of table.rows) {
      const cell = row.cells[column.id];
      const values = cell !== null && typeof cell === "object" ? cell : {};
      if (isBlank(values[source])) continue;
      total += 1;
      if (!isBlank(values[locale])) done += 1;
    }
  }
  return { total, done };
}

/** How much of the project's text is translated into a language. */
export function translationProgress(project: Project, locale: string): TranslationProgress {
  return project.tables
    .map((t) => progressIn(t, locale, project.defaultLocale))
    .reduce((a, b) => ({ total: a.total + b.total, done: a.done + b.done }), { total: 0, done: 0 });
}

/** The language after (or before) `current` in the project's list, wrapping round. */
export function stepLocale(project: Project, current: string, step: 1 | -1): string {
  const { locales } = project;
  const at = Math.max(0, locales.indexOf(current));
  return locales[(at + step + locales.length) % locales.length] ?? current;
}
