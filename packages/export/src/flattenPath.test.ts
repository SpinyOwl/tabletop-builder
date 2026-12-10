import { describe, expect, it } from "vitest";
import { flattenPath } from "./flattenPath";
import { translate } from "./matrix";

const round = (lines: ReturnType<typeof flattenPath>) =>
  lines.map((l) => ({ ...l, points: l.points.map((p) => [+p.x.toFixed(3), +p.y.toFixed(3)]) }));

describe("flattenPath", () => {
  it("keeps straight lines, absolute and relative, and closes on Z", () => {
    expect(round(flattenPath("M0 0H10V5L0 5Z m20 0 l5 0 5 5"))).toEqual([
      {
        points: [
          [0, 0],
          [10, 0],
          [10, 5],
          [0, 5],
        ],
        closed: true,
      },
      {
        points: [
          [20, 0],
          [25, 0],
          [30, 5],
        ],
        closed: false,
      },
    ]);
  });

  it("reads packed numbers: repeated dots, exponents, no separators", () => {
    expect(round(flattenPath("M1.5.5L-2e1,.25"))).toEqual([
      {
        points: [
          [1.5, 0.5],
          [-20, 0.25],
        ],
        closed: false,
      },
    ]);
  });

  it("moves every point by the matrix", () => {
    expect(round(flattenPath("M0 0L1 2", translate(10, 20)))).toEqual([
      {
        points: [
          [10, 20],
          [11, 22],
        ],
        closed: false,
      },
    ]);
  });

  it("cuts a circle into chords that stay within 0.05 mm of it", () => {
    const [circle] = flattenPath("M0 22A22 22 0 1 0 44 22A22 22 0 1 0 0 22Z");
    expect(circle!.closed).toBe(true);
    expect(circle!.points.length).toBeGreaterThan(40);
    for (const [i, p] of circle!.points.entries()) {
      expect(Math.hypot(p.x - 22, p.y - 22)).toBeCloseTo(22, 6);
      const q = circle!.points[(i + 1) % circle!.points.length]!;
      const mid = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 };
      expect(22 - Math.hypot(mid.x - 22, mid.y - 22)).toBeLessThanOrEqual(0.05);
    }
  });

  it("follows the arc's sweep direction", () => {
    // From (10,0) to (0,10) about (0,0): sweep 1 goes through (7.07, 7.07).
    const [cw] = flattenPath("M10 0A10 10 0 0 1 0 10");
    const [ccw] = flattenPath("M10 0A10 10 0 1 0 0 10");
    const mid = (l: typeof cw) => l!.points[Math.floor(l!.points.length / 2)]!;
    expect(mid(cw).x).toBeGreaterThan(0);
    expect(mid(cw).y).toBeGreaterThan(0);
    expect(mid(ccw).y).toBeLessThan(0);
  });

  it("flattens Bézier curves and mirrors smooth control points", () => {
    const [curve] = flattenPath("M0 0C0 10 10 10 10 0S20 -10 20 0");
    const pts = curve!.points;
    expect(pts.at(-1)).toEqual({ x: 20, y: 0 });
    // First hump goes down (y > 0), the mirrored second one up.
    expect(Math.max(...pts.map((p) => p.y))).toBeCloseTo(7.5, 1);
    expect(Math.min(...pts.map((p) => p.y))).toBeCloseTo(-7.5, 1);
    const [quad] = flattenPath("M0 0Q5 10 10 0T20 0");
    expect(Math.max(...quad!.points.map((p) => p.y))).toBeCloseTo(5, 1);
    expect(Math.min(...quad!.points.map((p) => p.y))).toBeCloseTo(-5, 1);
  });
});
