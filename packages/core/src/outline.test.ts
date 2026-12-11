import { describe, expect, it } from "vitest";
import { isRectShape, outlinePath } from "./outline";
import { pathToCustomShape } from "./shape/convert";

const box = { width: 20, height: 10, radius: 0 };

describe("outlinePath", () => {
  it("draws a sharp rectangle without arcs", () => {
    expect(outlinePath(box)).toBe("M0 0L20 0L20 10L0 10Z");
  });

  it("grows a rectangle by the offset", () => {
    expect(outlinePath(box, 3)).toBe("M-3 -3L23 -3L23 13L-3 13Z");
  });

  it("rounds corners and grows the radius with the offset", () => {
    expect(outlinePath({ ...box, radius: 2 })).toBe(
      "M2 0H18A2 2 0 0 1 20 2V8A2 2 0 0 1 18 10H2A2 2 0 0 1 0 8V2A2 2 0 0 1 2 0Z",
    );
    expect(outlinePath({ ...box, radius: 2 }, 1)).toContain("A3 3");
  });

  it("clamps the radius to half the shorter side", () => {
    expect(outlinePath({ ...box, radius: 50 })).toContain("A5 5");
  });

  it("draws an ellipse inscribed in the box", () => {
    expect(outlinePath({ ...box, shape: { kind: "ellipse" } })).toBe(
      "M0 5A10 5 0 1 0 20 5A10 5 0 1 0 0 5Z",
    );
    expect(outlinePath({ ...box, shape: { kind: "ellipse" } }, 2)).toBe(
      "M-2 5A12 7 0 1 0 22 5A12 7 0 1 0 -2 5Z",
    );
  });

  it("draws a pointy hexagon with vertices at top and bottom", () => {
    const d = outlinePath({
      width: 26,
      height: 30,
      radius: 0,
      shape: { kind: "hex", orientation: "pointy" },
    });
    expect(d).toBe("M13 0L26 7.5L26 22.5L13 30L0 22.5L0 7.5Z");
  });

  it("draws a flat hexagon with vertices left and right", () => {
    const d = outlinePath({
      width: 30,
      height: 26,
      radius: 0,
      shape: { kind: "hex", orientation: "flat" },
    });
    expect(d).toBe("M0 13L7.5 0L22.5 0L30 13L22.5 26L7.5 26Z");
  });

  it("moves straight hex sides by the offset and the points by offset / cos 30°", () => {
    const d = outlinePath(
      { width: 26, height: 30, radius: 0, shape: { kind: "hex", orientation: "pointy" } },
      2,
    );
    const k = 2 / Math.cos(Math.PI / 6);
    expect(d.startsWith(`M13 ${-Math.round(k * 1000) / 1000}L28 `)).toBe(true);
  });

  it("draws a custom shape from its points without an offset", () => {
    const shape = pathToCustomShape("M0 0L10 0L5 8Z")!;
    expect(outlinePath({ ...box, shape })).toBe("M0 0L10 0L5 8Z");
  });

  it("grows and shrinks a custom shape along its outline", () => {
    const shape = pathToCustomShape("M0 0H10V10H0Z")!;
    expect(outlinePath({ ...box, shape }, 1)).toMatch(/-1 -1/);
    expect(outlinePath({ ...box, shape }, -1)).toMatch(/1 1/);
  });

  it("shrinks a rounded rectangle for the safe area with a smaller radius", () => {
    expect(outlinePath({ ...box, radius: 3 }, -1)).toBe(
      "M3 1H17A2 2 0 0 1 19 3V7A2 2 0 0 1 17 9H3A2 2 0 0 1 1 7V3A2 2 0 0 1 3 1Z",
    );
  });

  it("is empty when the safe area swallows the shape", () => {
    expect(outlinePath({ ...box, shape: { kind: "ellipse" } }, -5)).toBe("");
  });

  it("is empty when a hexagon's pointed ends cross before its sides", () => {
    const shape = { kind: "hex" as const, orientation: "pointy" as const };
    expect(outlinePath({ width: 30, height: 20, radius: 0, shape }, -9)).toBe("");
  });
});

describe("isRectShape", () => {
  it("treats a missing shape and rect as rectangles", () => {
    expect(isRectShape(undefined)).toBe(true);
    expect(isRectShape({ kind: "rect" })).toBe(true);
    expect(isRectShape({ kind: "ellipse" })).toBe(false);
  });
});
