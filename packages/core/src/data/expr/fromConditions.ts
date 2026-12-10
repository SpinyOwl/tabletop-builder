import type { Condition } from "../../model/binding";

const BARE_NAME = /^[A-Za-z_$Ѐ-ӿ][\w$.Ѐ-ӿ]*$/;
const RESERVED = new Set(["and", "or", "not", "contains", "true", "false", "null"]);

const OPERATOR: Record<Exclude<Condition["op"], "empty" | "notEmpty">, string> = {
  eq: "==",
  ne: "!=",
  gt: ">",
  gte: ">=",
  lt: "<",
  lte: "<=",
  contains: "contains",
};

/** A field as the expression language spells it: bare, or `[With spaces]`. */
function fieldRef(name: string): string {
  return BARE_NAME.test(name) && !RESERVED.has(name) ? name : `[${name}]`;
}

function literal(value: string | number | undefined): string {
  if (typeof value === "number") return String(value);
  return `"${(value ?? "").replace(/["\\]/g, "\\$&")}"`;
}

function conditionExpr({ field, op, value }: Condition): string {
  const ref = fieldRef(field);
  if (op === "empty") return `${ref} == ""`;
  if (op === "notEmpty") return `${ref} != ""`;
  return `${ref} ${OPERATOR[op]} ${literal(value)}`;
}

/**
 * The condition builder's rows as one expression with the same meaning,
 * so switching to the "expression" mode keeps the user's filter.
 */
export function conditionsExpr(conditions: readonly Condition[], combine: "and" | "or"): string {
  return conditions.map(conditionExpr).join(` ${combine} `);
}
