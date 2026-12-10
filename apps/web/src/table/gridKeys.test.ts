import { describe, expect, it } from "vitest";
import type { Column } from "@ttb/core";
import { editText, moveCursor, parseCellInput } from "./gridKeys";

const column = (type: Column["type"]): Column => ({
  id: "c",
  name: "C",
  type,
  translatable: false,
});

describe("moveCursor", () => {
  const at = { row: 1, col: 1 };
  it("moves by arrows, Enter and Tab within the grid", () => {
    expect(moveCursor(at, "ArrowUp", false, 3, 3)).toEqual({ row: 0, col: 1 });
    expect(moveCursor(at, "Enter", false, 3, 3)).toEqual({ row: 2, col: 1 });
    expect(moveCursor(at, "Enter", true, 3, 3)).toEqual({ row: 0, col: 1 });
    expect(moveCursor(at, "Tab", true, 3, 3)).toEqual({ row: 1, col: 0 });
    expect(moveCursor({ row: 2, col: 2 }, "ArrowRight", false, 3, 3)).toEqual({ row: 2, col: 2 });
    expect(moveCursor(at, "a", false, 3, 3)).toBeUndefined();
  });
});

describe("parseCellInput", () => {
  it("reads values by column type", () => {
    expect(parseCellInput(" ", column("text"))).toBeNull();
    expect(parseCellInput("3,5", column("number"))).toBe(3.5);
    expect(parseCellInput("lots", column("number"))).toBe("lots");
    expect(parseCellInput("да", column("bool"))).toBe(true);
    expect(parseCellInput("#fff", column("color"))).toBe("#fff");
    expect(editText(null)).toBe("");
    expect(editText(4)).toBe("4");
  });
});
