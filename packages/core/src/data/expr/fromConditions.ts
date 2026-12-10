import type { Condition } from "../../model/binding";

const BARE_NAME = /^[A-Za-z_$][\w$.]*$/;
const RESERVED = new Set([
  "and",
  "or",
  "not",
  "in",
  "of",
  "if",
  "then",
  "else",
  "mod",
  "true",
  "false",
  "null",
]);

const OPERATOR: Record<Exclude<Condition["op"], "empty" | "notEmpty" | "contains">, string> = {
  eq: "==",
  ne: "!=",
  gt: ">",
  gte: ">=",
  lt: "<",
  lte: "<=",
};

const escape = (text: string, quote: string) =>
  text.replace(quote === '"' ? /["\\]/g : /['\\]/g, "\\$&");

/** A field as the expression language spells it: bare, or `'Quoted name'`. */
export function fieldRef(name: string): string {
  return BARE_NAME.test(name) && !RESERVED.has(name) ? name : `'${escape(name, "'")}'`;
}

function literal(value: string | number | undefined): string {
  if (typeof value === "number") return String(value);
  return `"${escape(value ?? "", '"')}"`;
}

function conditionExpr({ field, op, value }: Condition): string {
  const ref = fieldRef(field);
  if (op === "empty") return `empty(${ref})`;
  if (op === "notEmpty") return `not empty(${ref})`;
  if (op === "contains") return `contains(${ref}, ${literal(value)})`;
  return `${ref} ${OPERATOR[op]} ${literal(value)}`;
}

/**
 * The condition builder's rows as one expression with the same meaning,
 * so switching to the "expression" mode keeps the user's filter.
 */
export function conditionsExpr(conditions: readonly Condition[], combine: "and" | "or"): string {
  return conditions.map(conditionExpr).join(` ${combine} `);
}
