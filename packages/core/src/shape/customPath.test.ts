import { describe, expect, it } from "vitest";
import type { CustomShape, ShapePoint } from "../model/shape";
import { pathPolygons } from "../path/offset";
import { customShapePath } from "./customPath";

const box = { width: 20, height: 10 };
const corner = (x: number, y: number, radius = 0): ShapePoint => ({ x, y, type: "corner", radius });
const shape = (points: ShapePoint[], mirror: CustomShape["mirror"] = "none"): CustomShape => ({
  kind: "custom",
  mirror,
  contours: [{ points }],
});

function bounds(d: string) {
  const pts = pathPolygons(d).flat();
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}

describe("customShapePath", () => {
  it("draws straight sides as lines and handles as cubics", () => {
    expect(customShapePath(shape([corner(0, 0), corner(20, 0), corner(10, 10)]), box)).toBe(
      "M0 0L20 0L10 10Z",
    );
    const curved = shape([
      corner(0, 0),
      { ...corner(20, 0), out: { x: 20, y: 10 } },
      corner(0, 10),
    ]);
    expect(customShapePath(curved, box)).toBe("M0 0L20 0C20 10 0 10 0 10Z");
  });

  it("mirrors a right half left↔right through the box centre", () => {
    const half = shape([corner(10, 0), corner(20, 5), corner(10, 10)], "x");
    expect(customShapePath(half, box)).toBe("M10 0L20 5L10 10L0 5Z");
  });

  it("mirrors a top half top↕bottom", () => {
    const half = shape([corner(0, 5), corner(10, 0), corner(20, 5)], "y");
    expect(customShapePath(half, box)).toBe("M0 5L10 0L20 5L10 10Z");
  });

  it("mirrors a quarter both ways into a closed outline", () => {
    const quarter = shape([corner(10, 0), corner(20, 0), corner(20, 5)], "xy");
    expect(bounds(customShapePath(quarter, box))).toEqual([0, 0, 20, 10]);
    expect(customShapePath(quarter, box).match(/[LC]/g)).toHaveLength(7);
  });

  it("keeps a curve smooth across the mirror axis", () => {
    const half = shape(
      [
        { ...corner(10, 0), out: { x: 15, y: 0 } },
        { ...corner(20, 10), in: { x: 20, y: 5 } },
        corner(10, 10),
      ],
      "x",
    );
    const d = customShapePath(half, box);
    expect(d.startsWith("M10 0C15 0")).toBe(true);
    expect(d.endsWith("C0 5 5 0 10 0Z")).toBe(true);
  });

  it("rounds a corner with its radius, staying inside the sharp one", () => {
    const square = shape([corner(0, 0), corner(10, 0, 2), corner(10, 10), corner(0, 10)]);
    const d = customShapePath(square, box);
    expect(d).toContain("L8 0C");
    expect(d).toContain(" 10 2L10 10");
    expect(bounds(d)).toEqual([0, 0, 10, 10]);
  });

  it("limits the radius to half the shorter side", () => {
    const tiny = shape([corner(0, 0), corner(2, 0, 50), corner(2, 2), corner(0, 2)]);
    expect(bounds(customShapePath(tiny, box))).toEqual([0, 0, 2, 2]);
  });

  it("rounds every corner of a square by half its side into a circle", () => {
    const round = shape([corner(0, 0, 5), corner(10, 0, 5), corner(10, 10, 5), corner(0, 10, 5)]);
    expect(bounds(customShapePath(round, box))).toEqual([0, 0, 10, 10]);
  });

  it("keeps a point lying on its neighbour next to a rounded corner", () => {
    const doubled = shape([
      corner(0, 0),
      corner(10, 0, 2),
      corner(10, 10),
      corner(10, 10),
      corner(0, 10),
    ]);
    expect(bounds(customShapePath(doubled, box))).toEqual([0, 0, 10, 10]);
  });

  it("rounds a corner between two curves", () => {
    const tip = shape([
      corner(0, 0),
      corner(10, 0),
      { ...corner(5, 10, 1), in: { x: 9, y: 8 }, out: { x: 1, y: 8 } },
    ]);
    const [, , , maxY] = bounds(customShapePath(tip, box));
    expect(maxY).toBeLessThan(9.9);
    expect(maxY).toBeGreaterThan(8);
  });
});
