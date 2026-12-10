import { describe, expect, it } from "vitest";
import type { Condition } from "../../model/binding";
import { conditionsHold } from "./conditions";
import { compileExpr } from "./compile";
import { conditionsExpr } from "./fromConditions";
import { truthy } from "./values";

const rows = [
  { Name: "Fireball", Cost: 3, "School of magic": "fire" },
  { Name: 'Say "hi"', Cost: 0, "School of magic": "" },
  { Name: "Heal", Cost: 2, "School of magic": "life" },
];

function sameRows(conditions: Condition[], combine: "and" | "or") {
  const keep = compileExpr(conditionsExpr(conditions, combine));
  for (const row of rows) {
    const read = (name: string) => row[name as keyof typeof row] ?? null;
    expect(truthy(keep(read))).toBe(conditionsHold(conditions, combine, read));
  }
}

describe("conditionsExpr", () => {
  it("spells fields, operators and values", () => {
    const expr = conditionsExpr(
      [
        { field: "Cost", op: "gte", value: 2 },
        { field: "School of magic", op: "notEmpty" },
        { field: "and", op: "contains", value: 'a"b' },
        { field: "it's", op: "empty" },
      ],
      "and",
    );
    expect(expr).toBe(
      `Cost >= 2 and not empty('School of magic') and contains('and', "a\\"b") and empty('it\\'s')`,
    );
  });

  it("keeps the meaning of every operator", () => {
    const ops: Condition["op"][] = ["eq", "ne", "gt", "gte", "lt", "lte", "contains"];
    for (const op of ops) sameRows([{ field: "Cost", op, value: 2 }], "and");
    sameRows([{ field: "School of magic", op: "empty" }], "and");
    sameRows([{ field: "Name", op: "contains", value: '"hi"' }], "and");
    sameRows(
      [
        { field: "Cost", op: "lt", value: 1 },
        { field: "School of magic", op: "eq", value: "life" },
      ],
      "or",
    );
  });
});
