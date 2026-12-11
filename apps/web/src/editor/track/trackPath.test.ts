import { describe, expect, it } from "vitest";
import { movePathPoint, pathHandles, withSpaceLabel } from "./trackPath";

const D = "M0 0 C0 10 10 10 10 0 L20 0";

describe("custom track path editing", () => {
  it("offers each point once and the Bézier controls", () => {
    expect(pathHandles(D).map((h) => `${h.seg}${h.key}${h.control ? "*" : ""}`)).toEqual([
      "0from",
      "0c1*",
      "0c2*",
      "0to",
      "1to",
    ]);
  });

  it("moves a shared point in both segments and keeps the rest", () => {
    expect(movePathPoint(D, 0, "to", { x: 12, y: 3 })).toBe("M0 0 C0 10 10 10 12 3 L20 0");
    expect(movePathPoint(D, 0, "c1", { x: 1.234, y: 9 })).toBe("M0 0 C1.23 9 10 10 10 0 L20 0");
    expect(movePathPoint(D, 1, "c1", { x: 0, y: 0 })).toBe(D);
  });
});

describe("space labels", () => {
  it("sets one space's text and drops trailing blanks", () => {
    expect(withSpaceLabel([], 2, "Go")).toEqual(["", "", "Go"]);
    expect(withSpaceLabel(["", "", "Go"], 2, "")).toEqual([]);
  });
});
