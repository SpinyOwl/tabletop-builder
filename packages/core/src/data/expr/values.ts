import type { Scalar } from "../../model/common";

/** Value of a field name in an expression; undefined counts as null. */
export type FieldReader = (name: string) => Scalar | undefined;

/** null, "", 0 and false are false; everything else is true. */
export function truthy(value: Scalar): boolean {
  return value !== null && value !== "" && value !== 0 && value !== false;
}

function asNumber(value: Scalar): number | undefined {
  if (typeof value === "number") return value;
  if (typeof value === "boolean") return value ? 1 : 0;
  if (value === null || value.trim() === "") return undefined;
  const n = Number(value.replace(",", "."));
  return Number.isFinite(n) ? n : undefined;
}

/** A value as text; null is empty. */
export const valueText = (value: Scalar): string => (value === null ? "" : String(value));

/** Compares as numbers when both sides read as numbers, else as text. */
export function compareValues(a: Scalar, b: Scalar): number {
  const x = asNumber(a);
  const y = asNumber(b);
  if (x !== undefined && y !== undefined) return x - y;
  return valueText(a).localeCompare(valueText(b));
}

/** Number arithmetic; null when a side is not a number or the result is not finite. */
export function arithmetic(op: "-" | "*" | "/" | "%", a: Scalar, b: Scalar): Scalar {
  const x = asNumber(a);
  const y = asNumber(b);
  if (x === undefined || y === undefined) return null;
  const result = op === "-" ? x - y : op === "*" ? x * y : op === "/" ? x / y : x % y;
  return Number.isFinite(result) ? result : null;
}

/** Adds numbers, else joins the values as text. */
export function plus(a: Scalar, b: Scalar): Scalar {
  const x = asNumber(a);
  const y = asNumber(b);
  return x !== undefined && y !== undefined ? x + y : valueText(a) + valueText(b);
}
