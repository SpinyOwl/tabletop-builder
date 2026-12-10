import { describe, expect, it } from "vitest";
import type { Scalar } from "../../model/common";
import { compileExpr } from "./compile";
import { ExprError } from "./errors";
import { truthy } from "./values";

const fields: Record<string, Scalar> = {
  cost: 3,
  name: "Fireball",
  text: "4,5",
  rare: true,
  empty: "",
  "Card type": "spell",
  Стоимость: 2,
  "row.Name": "Fireball",
  $index: 1,
};
const read = (name: string) => fields[name];
const run = (src: string) => compileExpr(src)(read);

describe("compileExpr", () => {
  it("does arithmetic, joining text when a side is not a number", () => {
    expect(run("cost * 2 + 1")).toBe(7);
    expect(run("text + 1")).toBe(5.5);
    expect(run('name + "!"')).toBe("Fireball!");
    expect(run("-cost mod 2")).toBe(-1);
    expect(run("cost / 0")).toBeNull();
    expect(run("name - 1")).toBeNull();
  });

  it("compares numbers as numbers and text as text", () => {
    expect(run('cost == "3"')).toBe(true);
    expect(run("cost >= 3 and cost < 4")).toBe(true);
    expect(run("'Card type' != \"spell\"")).toBe(false);
    expect(run("'Стоимость' + 1")).toBe(3);
    expect(run('contains(name, "fire")')).toBe(true);
    expect(run('name ~= "^Fi"')).toBe(true);
    expect(run("cost in (1, 2, 3)")).toBe(true);
  });

  it("reads dotted and $ names, constants and if/then/else", () => {
    expect(run('row.Name == "Fireball" and $index == 1')).toBe(true);
    expect(run("rare == true")).toBe(true);
    expect(run('if cost > 2 then "big" else "small"')).toBe("big");
  });

  it("treats missing fields as null and blank text as empty", () => {
    expect(run("missing")).toBeNull();
    expect(run("empty(missing) and empty(empty) and not empty(name)")).toBe(true);
    expect(run("not 5")).toBeNull();
    expect(run("constructor")).toBeNull();
    expect([null, "", 0, false, "0", 1].map(truthy)).toEqual([
      false,
      false,
      false,
      false,
      true,
      true,
    ]);
  });

  it("reports syntax errors with their position", () => {
    expect(() => compileExpr("cost <")).toThrow(ExprError);
    expect(() => compileExpr("a # b")).toThrow("(at 3)");
  });

  it("compiles each text once", () => {
    expect(compileExpr("cost + 1")).toBe(compileExpr("cost + 1"));
  });
});
