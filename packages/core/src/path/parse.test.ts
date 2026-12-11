import { describe, expect, it } from "vitest";
import { parsePath } from "./parse";

describe("parsePath", () => {
  it("reads absolute lines and closes the subpath", () => {
    const [p] = parsePath("M0 0L10 0V5H0Z");
    expect(p!.start).toEqual({ x: 0, y: 0 });
    expect(p!.segments.map((s) => s.to)).toEqual([
      { x: 10, y: 0 },
      { x: 10, y: 5 },
      { x: 0, y: 5 },
    ]);
    expect(p!.closed).toBe(true);
  });

  it("makes relative commands absolute and repeats implicit lines after m", () => {
    const [p] = parsePath("m1 1 2 0 0 2z");
    expect(p!.segments.map((s) => s.to)).toEqual([
      { x: 3, y: 1 },
      { x: 3, y: 3 },
    ]);
  });

  it("splits numbers written without separators", () => {
    const [p] = parsePath("M0-1L.5.5-2e1 1");
    expect(p!.start).toEqual({ x: 0, y: -1 });
    expect(p!.segments.map((s) => s.to)).toEqual([
      { x: 0.5, y: 0.5 },
      { x: -20, y: 1 },
    ]);
  });

  it("reflects the previous control point for S", () => {
    const [p] = parsePath("M0 0C0 1 1 2 2 2S4 3 4 0");
    const s = p!.segments[1]!;
    expect(s.kind === "cubic" && s.c1).toEqual({ x: 3, y: 2 });
  });

  it("turns quadratics into cubics with the same end points", () => {
    const [p] = parsePath("M0 0Q3 3 6 0T12 0");
    const [q, t] = p!.segments;
    expect(q).toEqual({
      kind: "cubic",
      c1: { x: 2, y: 2 },
      c2: { x: 4, y: 2 },
      to: { x: 6, y: 0 },
    });
    expect(t!.kind === "cubic" && t!.c1.y).toBeCloseTo(-2);
  });

  it("turns a half-circle arc into two quarter cubics ending on the arc", () => {
    const [p] = parsePath("M0 5A5 5 0 0 1 10 5");
    expect(p!.segments).toHaveLength(2);
    const mid = p!.segments[0]!.to;
    expect(mid.x).toBeCloseTo(5);
    expect(mid.y).toBeCloseTo(0);
    expect(p!.segments[1]!.to).toEqual({ x: 10, y: 5 });
  });

  it("reads arc flags written together", () => {
    const [p] = parsePath("M0 5a5 5 0 105 5");
    expect(p!.segments.at(-1)!.to).toEqual({ x: 5, y: 10 });
    expect(p!.segments.length).toBeGreaterThan(2);
  });

  it("keeps several subpaths and drops empty ones", () => {
    expect(parsePath("M0 0L1 1M5 5M2 2L3 3Z")).toHaveLength(2);
  });

  it("stops at garbage instead of throwing", () => {
    const [p] = parsePath("M0 0L1 1X9 9");
    expect(p!.segments.map((s) => s.to)).toEqual([{ x: 1, y: 1 }]);
    expect(parsePath("")).toEqual([]);
  });

  it("stops at a command cut short instead of reading the next letter as a number", () => {
    const [p] = parsePath("M0 0L1 1L5Z");
    expect(p!.segments.map((s) => s.to)).toEqual([{ x: 1, y: 1 }]);
  });
});
