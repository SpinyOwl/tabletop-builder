import { describe, expect, it } from "vitest";
import type { Condition } from "../../model/binding";
import type { Scalar } from "../../model/common";
import { conditionsHold } from "./conditions";
import { evaluate, truthy } from "./evaluate";
import { parseExpr } from "./parse";

const fields: Record<string, Scalar> = {
  cost: 3,
  name: "Fireball",
  text: "4,5",
  rare: true,
  empty: "",
  "Card type": "spell",
};
const read = (name: string) => fields[name];
const run = (src: string) => evaluate(parseExpr(src), read);

describe("evaluate", () => {
  it("does arithmetic, joining text when a side is not a number", () => {
    expect(run("cost * 2 + 1")).toBe(7);
    expect(run("text + 1")).toBe(5.5);
    expect(run('name + "!"')).toBe("Fireball!");
    expect(run("-cost % 2")).toBe(-1);
    expect(run("cost / 0")).toBeNull();
    expect(run("name - 1")).toBeNull();
  });

  it("compares numbers as numbers and text as text", () => {
    expect(run('cost = "3"')).toBe(true);
    expect(run("cost >= 3 && cost < 4")).toBe(true);
    expect(run('[Card type] != "spell"')).toBe(false);
    expect(run('name contains "fire"')).toBe(true);
  });

  it("treats missing fields as null and uses truthiness", () => {
    expect(run("missing")).toBeNull();
    expect(run("not missing")).toBe(true);
    expect(run("empty or rare")).toBe(true);
    expect(run("rare and 0")).toBe(false);
    expect([null, "", 0, false, "0", 1].map(truthy)).toEqual([
      false,
      false,
      false,
      false,
      true,
      true,
    ]);
  });
});

describe("conditionsHold", () => {
  it("joins builder rows with and/or", () => {
    const cost = (op: "gt" | "lte", value: number) => ({ field: "cost", op, value });
    expect(conditionsHold([cost("gt", 2), cost("lte", 3)], "and", read)).toBe(true);
    expect(conditionsHold([cost("gt", 5), cost("lte", 3)], "and", read)).toBe(false);
    expect(conditionsHold([cost("gt", 5), cost("lte", 3)], "or", read)).toBe(true);
    expect(conditionsHold([], "and", read)).toBe(true);
  });

  it("checks every operator", () => {
    const check = (field: string, op: Condition["op"], value?: string | number) =>
      conditionsHold([{ field, op, value }], "and", read);
    expect(check("empty", "empty")).toBe(true);
    expect(check("missing", "empty")).toBe(true);
    expect(check("name", "notEmpty")).toBe(true);
    expect(check("name", "contains", "BALL")).toBe(true);
    expect(check("cost", "eq", "3")).toBe(true);
    expect(check("cost", "ne", 3)).toBe(false);
    expect(check("cost", "gte", 3)).toBe(true);
    expect(check("cost", "lt", 3)).toBe(false);
  });
});
