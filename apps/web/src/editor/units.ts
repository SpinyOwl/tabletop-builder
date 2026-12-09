import type { I18n } from "../i18n/context";

/** Millimetres are spelled in the UI language ("мм" / "mm"); other units are symbols. */
export function unitLabel(unit: string, t: I18n["t"]): string {
  return unit === "mm" ? t("unit.mm") : unit;
}

/** "63 × 88 мм" */
export function formatSizeMm(w: number, h: number, t: I18n["t"]): string {
  return `${w} × ${h} ${t("unit.mm")}`;
}

/** "12.5 мм" */
export function formatMm(value: number | string, t: I18n["t"]): string {
  return `${value} ${t("unit.mm")}`;
}
