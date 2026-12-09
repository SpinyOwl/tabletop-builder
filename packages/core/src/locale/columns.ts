import type { Localized, Scalar } from "../model/common";

const LOCALE_SEPARATOR = "@";

/** Splits a CSV header "Name@ru" into its column name and language. */
export function headerLocale(header: string): { name: string; locale?: string } {
  const at = header.lastIndexOf(LOCALE_SEPARATOR);
  if (at <= 0) return { name: header };
  return { name: header.slice(0, at), locale: header.slice(at + 1) };
}

/** A column built from one or more CSV headers. */
export interface HeaderGroup {
  name: string;
  translatable: boolean;
  /** Language (or "" for a plain header) → header index. */
  sources: Map<string, number>;
}

/** Merges "Name@en" + "Name@ru" headers into one translatable column, in first-seen order. */
export function groupHeaders(headers: string[]): HeaderGroup[] {
  const groups = new Map<string, HeaderGroup>();
  headers.forEach((header, index) => {
    const { name, locale = "" } = headerLocale(header);
    const group = groups.get(name) ?? { name, translatable: false, sources: new Map() };
    group.sources.set(locale, index);
    group.translatable ||= locale !== "";
    groups.set(name, group);
  });
  return [...groups.values()];
}

/** Cell value of a header group for one CSV record; a plain header counts as `defaultLocale`. */
export function groupCell(group: HeaderGroup, record: Scalar[], defaultLocale: string): Localized {
  if (!group.translatable) return record[group.sources.get("")!] ?? null;
  const out: Record<string, Scalar> = {};
  for (const [locale, index] of group.sources) out[locale || defaultLocale] = record[index] ?? null;
  return out;
}

/** CSV headers for a column on export: one "Name@xx" per language when translatable. */
export function columnHeaders(name: string, translatable: boolean, locales: string[]): string[] {
  return translatable ? locales.map((l) => `${name}${LOCALE_SEPARATOR}${l}`) : [name];
}
