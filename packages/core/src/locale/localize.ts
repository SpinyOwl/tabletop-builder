import type { Localized, Scalar } from "../model/common";
import type { Column, Row } from "../model/data";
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

/** Languages an export run produces files for. */
export function exportLocales(profile: PrintProfile, project: Project): string[] {
  if (profile.locales === "all") return project.locales;
  if (profile.locales === "default") return [project.defaultLocale];
  return profile.locales.filter((l) => project.locales.includes(l));
}
