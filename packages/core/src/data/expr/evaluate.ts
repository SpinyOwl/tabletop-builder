import type { Scalar } from "../../model/common";
import type { BinaryOp, ExprNode } from "./parse";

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

function arithmetic(op: "-" | "*" | "/" | "%", a: Scalar, b: Scalar): Scalar {
  const x = asNumber(a);
  const y = asNumber(b);
  if (x === undefined || y === undefined) return null;
  const result = op === "-" ? x - y : op === "*" ? x * y : op === "/" ? x / y : x % y;
  return Number.isFinite(result) ? result : null;
}

function plus(a: Scalar, b: Scalar): Scalar {
  const x = asNumber(a);
  const y = asNumber(b);
  return x !== undefined && y !== undefined ? x + y : valueText(a) + valueText(b);
}

function applyBinary(op: BinaryOp, a: Scalar, b: Scalar): Scalar {
  switch (op) {
    case "==":
      return compareValues(a, b) === 0;
    case "!=":
      return compareValues(a, b) !== 0;
    case "<":
      return compareValues(a, b) < 0;
    case "<=":
      return compareValues(a, b) <= 0;
    case ">":
      return compareValues(a, b) > 0;
    case ">=":
      return compareValues(a, b) >= 0;
    case "contains":
      return valueText(a).toLowerCase().includes(valueText(b).toLowerCase());
    case "+":
      return plus(a, b);
    default:
      return arithmetic(op as "-" | "*" | "/" | "%", a, b);
  }
}

/** Walks a parsed expression; `and`/`or` stop early like in most languages. */
export function evaluate(node: ExprNode, read: FieldReader): Scalar {
  switch (node.kind) {
    case "literal":
      return node.value;
    case "field":
      return read(node.name) ?? null;
    case "not":
      return !truthy(evaluate(node.operand, read));
    case "negate":
      return arithmetic("-", 0, evaluate(node.operand, read));
    case "binary": {
      const left = evaluate(node.left, read);
      if (node.op === "and") return truthy(left) && truthy(evaluate(node.right, read));
      if (node.op === "or") return truthy(left) || truthy(evaluate(node.right, read));
      return applyBinary(node.op, left, evaluate(node.right, read));
    }
  }
}
