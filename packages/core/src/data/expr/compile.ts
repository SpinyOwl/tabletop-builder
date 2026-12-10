import { compileExpression, type Operators } from "filtrex";
import type { Scalar } from "../../model/common";
import { isBlank } from "../../locale/localize";
import { fromSyntaxError } from "./errors";
import { arithmetic, compareValues, plus, valueText, type FieldReader } from "./values";

/** A compiled expression: give it the card's fields, get its value. */
export type Compiled = (read: FieldReader) => Scalar;

/** Root object filtrex reads names from; wraps the caller's reader. */
class Fields {
  constructor(readonly read: FieldReader) {}
}

const fieldValue = (name: string, _get: unknown, obj: unknown): unknown =>
  obj instanceof Fields ? (obj.read(name) ?? null) : null;

/** Table cells are often numbers stored as text, so compare and count like values.ts. */
const OPERATORS: Operators = {
  "+": (a: Scalar, b: Scalar) => plus(a, b),
  "-": (a: Scalar, b?: Scalar) => (b === undefined ? arithmetic("-", 0, a) : arithmetic("-", a, b)),
  "*": (a: Scalar, b: Scalar) => arithmetic("*", a, b),
  "/": (a: Scalar, b: Scalar) => arithmetic("/", a, b),
  "%": (a: Scalar, b: Scalar) => arithmetic("%", a, b),
  "==": (a: Scalar, b: Scalar) => compareValues(a, b) === 0,
  "!=": (a: Scalar, b: Scalar) => compareValues(a, b) !== 0,
  "<": (a: Scalar, b: Scalar) => compareValues(a, b) < 0,
  "<=": (a: Scalar, b: Scalar) => compareValues(a, b) <= 0,
  ">": (a: Scalar, b: Scalar) => compareValues(a, b) > 0,
  ">=": (a: Scalar, b: Scalar) => compareValues(a, b) >= 0,
};
const MOD = { mod: (a: Scalar, b: Scalar) => arithmetic("%", a, b) };

const FUNCTIONS = {
  contains: (text: Scalar, part: Scalar) =>
    valueText(text).toLowerCase().includes(valueText(part).toLowerCase()),
  empty: (value: Scalar) => isBlank(value),
};
const CONSTANTS = { true: true, false: false, null: null };

function asScalar(value: unknown): Scalar {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value === "string" || typeof value === "boolean") return value;
  return null;
}

function compileFresh(source: string): Compiled {
  let run: (data: unknown) => unknown;
  try {
    run = compileExpression(source, {
      operators: { ...OPERATORS, ...MOD } as Operators,
      extraFunctions: FUNCTIONS,
      constants: CONSTANTS,
      customProp: fieldValue,
    });
  } catch (error) {
    throw error instanceof Error ? fromSyntaxError(error) : error;
  }
  // filtrex returns (not throws) runtime errors such as `not 5`: they give null.
  return (read) => asScalar(run(new Fields(read)));
}

const CACHE_LIMIT = 500;
const cache = new Map<string, Compiled>();

/**
 * Compiles an expression in the filtrex language (see docs/data-model.md),
 * once per distinct text. Throws ExprError on a syntax error.
 */
export function compileExpr(source: string): Compiled {
  let compiled = cache.get(source);
  if (!compiled) {
    compiled = compileFresh(source);
    if (cache.size >= CACHE_LIMIT) cache.clear();
    cache.set(source, compiled);
  }
  return compiled;
}
