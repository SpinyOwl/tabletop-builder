import { describe, expect, it } from "vitest";
import { pathSegments, pointsAlong } from "./path";

describe("path sampling", () => {
  it("reads absolute and relative commands with implicit linetos", () => {
    const segs = pathSegments("M0 0 10 0 v10 h-10 Z");
    expect(segs.map((s) => s.to)).toEqual([
      { x: 10, y: 0 },
      { x: 10, y: 10 },
      { x: 0, y: 10 },
      { x: 0, y: 0 },
    ]);
    const q = pathSegments("M0 0 Q 10 10 20 0")[0]!;
    expect(q.kind).toBe("cubic");
  });

  it("spreads points evenly by length with the direction of travel", () => {
    const pts = pointsAlong("M0 0 H10 V10", 3);
    expect(pts.map((p) => [p.x, p.y])).toEqual([
      [0, 0],
      [10, 0],
      [10, 10],
    ]);
    expect(pts[2]!.angle).toBe(90);
    expect(pointsAlong("", 3)).toEqual([]);
  });

  it("walks a curve end to end", () => {
    const pts = pointsAlong("M0 0 C0 10 10 10 10 0", 5);
    expect(pts[0]).toMatchObject({ x: 0, y: 0 });
    expect(pts[4]!.x).toBeCloseTo(10);
    expect(pts[4]!.y).toBeCloseTo(0);
    expect(pts[2]!.x).toBeCloseTo(5);
  });
});
