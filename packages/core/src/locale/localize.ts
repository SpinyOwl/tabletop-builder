import type { Localized, Scalar } from "../model/common";
import type { Row, Table } from "../model/data";
import type { PrintProfile } from "../model/print";
import type { Project } from "../model/project";

/** A looked-up text, with whether it fell back to the default language. */
export interface Resolved {
  value: Scalar;
  /** True when the requested language had no value and the default was used. */
  missing: boolean;
}

export interface LocaleRequest {
  locale: string;
  fallback: string;
}

const LOCALE_SEPARATOR = "@";

/** Splits "Name@ru" into its base column name and language. */
export function columnLocale(name: string): { base: string; locale?: string } {
  const at = name.lastIndexOf(LOCALE_SEPARATOR);
  if (at <= 0) return { base: name };
  return { base: name.slice(0, at), locale: name.slice(at + 1) };
}

function isEmpty(v: Scalar | undefined): v is null | undefined | "" {
  return v === undefined || v === null || v === "";
}

/** Picks the value for a language, falling back to the default one. */
function pick(get: (locale: string) => Scalar | undefined, req: LocaleRequest): Resolved {
  const own = get(req.locale);
  if (!isEmpty(own)) return { value: own, missing: false };
  const fallback = get(req.fallback);
  return { value: isEmpty(fallback) ? null : fallback, missing: req.locale !== req.fallback };
}

/** Resolves a plain or per-language value (variables, keyword reminders). */
export function resolveLocalized(value: Localized, req: LocaleRequest): Resolved {
  if (value === null || typeof value !== "object") return { value, missing: false };
  return pick((l) => value[l], req);
}

/**
 * Value of a translatable column for a row: "Name@ru" for Russian, then
 * "Name@<default>", then the plain "Name" column.
 */
export function cellValue(table: Table, row: Row, base: string, req: LocaleRequest): Resolved {
  const byLocale = new Map<string | undefined, string>();
  for (const c of table.columns) {
    const { base: b, locale } = columnLocale(c.name);
    if (b === base) byLocale.set(locale, c.id);
  }
  const plain = byLocale.get(undefined);
  const get = (locale: string) => {
    const id = byLocale.get(locale) ?? (locale === req.fallback ? plain : undefined);
    return id === undefined ? undefined : row.cells[id];
  };
  if (byLocale.size === 1 && plain !== undefined) {
    return { value: row.cells[plain] ?? null, missing: false };
  }
  return pick(get, req);
}

/** {{t:key}}: looks a key up in the project's translation table. */
export function translate(project: Project, key: string, req: LocaleRequest): Resolved {
  const table = project.tables.find((t) => t.id === project.translationTable);
  const keyColumn = table?.key;
  const row = table?.rows.find((r) => keyColumn && r.cells[keyColumn] === key);
  if (!table || !row) return { value: key, missing: true };
  const columnFor = (locale: string) => table.columns.find((c) => c.name === locale)?.id;
  return pick((l) => {
    const id = columnFor(l);
    return id === undefined ? undefined : row.cells[id];
  }, req);
}

/** Languages an export run produces files for. */
export function exportLocales(profile: PrintProfile, project: Project): string[] {
  if (profile.locales === "all") return project.locales;
  if (profile.locales === "default") return [project.defaultLocale];
  return profile.locales.filter((l) => project.locales.includes(l));
}

export interface MissingTranslation {
  table: string;
  row: string;
  /** Base column name, or the key for the translation table. */
  column: string;
  locale: string;
}

/** Translatable column groups of a table: base name → language → column id. */
function translatableColumns(table: Table): Map<string, Map<string, string>> {
  const groups = new Map<string, Map<string, string>>();
  for (const c of table.columns) {
    const { base, locale } = columnLocale(c.name);
    if (!locale) continue;
    const group = groups.get(base) ?? new Map<string, string>();
    group.set(locale, c.id);
    groups.set(base, group);
  }
  return groups;
}

function missingInTable(table: Table, locales: string[]): MissingTranslation[] {
  const out: MissingTranslation[] = [];
  for (const [column, ids] of translatableColumns(table)) {
    for (const row of table.rows) {
      for (const locale of locales) {
        const id = ids.get(locale);
        if (id === undefined || isEmpty(row.cells[id])) {
          out.push({ table: table.id, row: row.id, column, locale });
        }
      }
    }
  }
  return out;
}

function missingInTranslationTable(table: Table, locales: string[]): MissingTranslation[] {
  const out: MissingTranslation[] = [];
  for (const row of table.rows) {
    const key = table.key === undefined ? row.id : String(row.cells[table.key] ?? row.id);
    for (const locale of locales) {
      const id = table.columns.find((c) => c.name === locale)?.id;
      if (id === undefined || isEmpty(row.cells[id])) {
        out.push({ table: table.id, row: row.id, column: key, locale });
      }
    }
  }
  return out;
}

/** Every cell that has no text in some project language. */
export function untranslatedCells(project: Project): MissingTranslation[] {
  return project.tables.flatMap((t) =>
    t.id === project.translationTable
      ? missingInTranslationTable(t, project.locales)
      : missingInTable(t, project.locales),
  );
}
