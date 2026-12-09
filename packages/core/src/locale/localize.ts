import type { Localized, Scalar } from "../model/common";
import type { Column, Row, Table } from "../model/data";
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

export function isBlank(v: Scalar | undefined): v is null | undefined | "" {
  return v === undefined || v === null || v === "";
}

/** Resolves a plain or per-language value, falling back to the default language. */
export function resolveLocalized(value: Localized | undefined, req: LocaleRequest): Resolved {
  if (value === undefined) return { value: null, missing: false };
  if (value === null || typeof value !== "object") return { value, missing: false };
  const own = value[req.locale];
  if (!isBlank(own)) return { value: own, missing: false };
  const fallback = value[req.fallback];
  return { value: isBlank(fallback) ? null : fallback, missing: req.locale !== req.fallback };
}

/** Value of a cell in the requested language. */
export function cellValue(row: Row, column: Column, req: LocaleRequest): Resolved {
  return resolveLocalized(row.cells[column.id], req);
}

/** The single translatable text column of the translation table. */
function translationColumn(table: Table): Column | undefined {
  return table.columns.find((c) => c.translatable && c.id !== table.key);
}

/** {{t:key}}: looks a key up in the project's translation table. */
export function translate(project: Project, key: string, req: LocaleRequest): Resolved {
  const table = project.tables.find((t) => t.id === project.translationTable);
  const column = table && translationColumn(table);
  const keyId = table?.key;
  const row = keyId === undefined ? undefined : table?.rows.find((r) => r.cells[keyId] === key);
  if (!column || !row) return { value: key, missing: true };
  return cellValue(row, column, req);
}

/** Languages an export run produces files for. */
export function exportLocales(profile: PrintProfile, project: Project): string[] {
  if (profile.locales === "all") return project.locales;
  if (profile.locales === "default") return [project.defaultLocale];
  return profile.locales.filter((l) => project.locales.includes(l));
}
