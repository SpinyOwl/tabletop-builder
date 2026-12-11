import { describe, expect, it } from "vitest";
import { offsetPath, pathPolygons } from "./offset";

const SHIELD = "M11 0L22 3.75V11.25C22 18.1 17.2 23.1 11 25C4.8 23.1 0 18.1 0 11.25V3.75Z";

function bounds(d: string) {
  const points = pathPolygons(d).flat();
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
}

describe("pathPolygons", () => {
  it("keeps curve points within 0.01 mm of a circle", () => {
    const [ring] = pathPolygons("M0 5A5 5 0 1 0 10 5A5 5 0 1 0 0 5Z");
    for (const p of ring!) expect(Math.abs(Math.hypot(p.x - 5, p.y - 5) - 5)).toBeLessThan(0.011);
  });
});

describe("offsetPath", () => {
  it("returns the path unchanged for no offset", () => {
    expect(offsetPath(SHIELD, 0)).toBe(SHIELD);
  });

  it("grows a square by the bleed with sharp corners", () => {
    expect(bounds(offsetPath("M0 0H10V10H0Z", 2))).toEqual({ x0: -2, x1: 12, y0: -2, y1: 12 });
  });

  it("grows regardless of the outline's direction", () => {
    expect(bounds(offsetPath("M0 0V10H10V0Z", 2))).toEqual({ x0: -2, x1: 12, y0: -2, y1: 12 });
  });

  it("grows the shield's straight sides by the bleed", () => {
    const b = bounds(offsetPath(SHIELD, 2));
    expect(b.x0).toBeCloseTo(-2, 2);
    expect(b.x1).toBeCloseTo(24, 2);
  });

  it("shrinks the shield for the safe area", () => {
    const b = bounds(offsetPath(SHIELD, -2.5));
    expect(b.x0).toBeCloseTo(2.5, 2);
    expect(b.x1).toBeCloseTo(19.5, 2);
    expect(b.y1).toBeLessThan(25 - 2.5);
  });

  it("offsets a subpath drawn inside another as part of one filled outline", () => {
    const d = "M0 0H10V10H0Z M2 2H8V8H2Z";
    expect(bounds(offsetPath(d, -1))).toEqual({ x0: 1, x1: 9, y0: 1, y1: 9 });
    expect(pathPolygons(offsetPath(d, -1))).toHaveLength(1);
  });

  it("keeps a hole drawn the other way round", () => {
    expect(pathPolygons(offsetPath("M0 0H10V10H0Z M2 2V8H8V2Z", 1))).toHaveLength(2);
  });

  it("is empty for coordinates too large to offset instead of throwing", () => {
    expect(offsetPath("M0 0L1e20 0L5 5Z", 1)).toBe("");
  });

  it("is empty when the outline shrinks to nothing", () => {
    expect(offsetPath("M0 0H4V4H0Z", -3)).toBe("");
  });
});
