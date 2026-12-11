import type { Locale } from "../i18n/locale";

export function formatBytes(bytes: number, locale: Locale): string {
  const units = locale === "ru" ? ["Б", "КБ", "МБ", "ГБ", "ТБ"] : ["B", "KB", "MB", "GB", "TB"];
  let v = bytes;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i++;
  }
  return `${new Intl.NumberFormat(locale, { maximumFractionDigits: v < 10 && i > 0 ? 1 : 0 }).format(v)} ${units[i]}`;
}

export function formatDate(iso: string, locale: Locale): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(
    new Date(iso),
  );
}

/** Hints up to this many characters show in full; longer ones fold after their first sentence. */
const INLINE_LIMIT = 90;

/** The first sentence and the rest, or the whole text when it is short or one sentence. */
export function splitHint(text: string): [lead: string, rest: string] {
  if (text.length <= INLINE_LIMIT) return [text, ""];
  const end = text.search(/[.!?…]\s/);
  return end < 0 ? [text, ""] : [text.slice(0, end + 1), text.slice(end + 2)];
}
