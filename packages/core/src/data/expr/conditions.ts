import type { Condition } from "../../model/binding";
import { isBlank } from "../../locale/localize";
import { compareValues, valueText, type FieldReader } from "./evaluate";

function holds(condition: Condition, read: FieldReader): boolean {
  const value = read(condition.field) ?? null;
  const target = condition.value ?? null;
  switch (condition.op) {
    case "empty":
      return isBlank(value);
    case "notEmpty":
      return !isBlank(value);
    case "contains":
      return valueText(value).toLowerCase().includes(valueText(target).toLowerCase());
    case "eq":
      return compareValues(value, target) === 0;
    case "ne":
      return compareValues(value, target) !== 0;
    case "gt":
      return compareValues(value, target) > 0;
    case "gte":
      return compareValues(value, target) >= 0;
    case "lt":
      return compareValues(value, target) < 0;
    case "lte":
      return compareValues(value, target) <= 0;
  }
}

/** The condition builder's rows joined with and/or; no rows means true. */
export function conditionsHold(
  conditions: readonly Condition[],
  combine: "and" | "or",
  read: FieldReader,
): boolean {
  if (conditions.length === 0) return true;
  const check = (c: Condition) => holds(c, read);
  return combine === "and" ? conditions.every(check) : conditions.some(check);
}
