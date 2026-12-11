import { describe, expect, it } from "vitest";
import { outlinePath } from "../outline";
import { pathPolygons } from "../path/offset";
import { customShapePath } from "./customPath";
import { customShapeBounds, pathToCustomShape, resizeShape, toCustomShape } from "./convert";

const SHIELD = "M11 0L22 3.75V11.25C22 18.1 17.2 23.1 11 25C4.8 23.1 0 18.1 0 11.25V3.75Z";

describe("toCustomShape", () => {
  it("turns a rounded rectangle into four corners with its radius", () => {
    const s = toCustomShape({ width: 20, height: 10, radius: 2 });
    expect(s.contours[0]!.points.map((p) => [p.x, p.y, p.radius])).toEqual([
      [0, 0, 2],
      [20, 0, 2],
      [20, 10, 2],
      [0, 10, 2],
    ]);
  });

  it("draws the same hexagon as the preset", () => {
    const spec = {
      width: 26,
      height: 30,
      radius: 0,
      shape: { kind: "hex" as const, orientation: "pointy" as const },
    };
    expect(customShapePath(toCustomShape(spec), spec)).toBe(outlinePath(spec));
  });

  it("draws an ellipse within 0.03 mm of the true one", () => {
    const s = toCustomShape({ width: 20, height: 20, radius: 0, shape: { kind: "ellipse" } });
    for (const p of pathPolygons(customShapePath(s, { width: 20, height: 20 }))[0]!)
      expect(Math.abs(Math.hypot(p.x - 10, p.y - 10) - 10)).toBeLessThan(0.03);
  });
});

describe("pathToCustomShape", () => {
  it("reads the shield into points with handles, closing onto the start", () => {
    const s = pathToCustomShape(SHIELD)!;
    const points = s.contours[0]!.points;
    expect(points.map((p) => [p.x, p.y])).toEqual([
      [11, 0],
      [22, 3.75],
      [22, 11.25],
      [11, 25],
      [0, 11.25],
      [0, 3.75],
    ]);
    expect(points[2]!.out).toEqual({ x: 22, y: 18.1 });
    expect(points[3]!.in).toEqual({ x: 17.2, y: 23.1 });
    expect(points[3]!.type).toBe("corner");
  });

  it("draws the shield back exactly", () => {
    const s = pathToCustomShape(SHIELD)!;
    expect(customShapePath(s, { width: 22, height: 25 })).toBe(
      "M11 0L22 3.75L22 11.25C22 18.1 17.2 23.1 11 25C4.8 23.1 0 18.1 0 11.25L0 3.75Z",
    );
  });

  it("marks points with handles in line as smooth", () => {
    const s = pathToCustomShape("M0 5C0 0 10 0 10 5C10 10 0 10 0 5Z")!;
    expect(s.contours[0]!.points.map((p) => p.type)).toEqual(["smooth", "smooth"]);
  });

  it("gives nothing for data without an area", () => {
    expect(pathToCustomShape("M0 0L5 5")).toBeUndefined();
    expect(pathToCustomShape("")).toBeUndefined();
  });
});

describe("resizeShape", () => {
  it("stretches a custom outline so it keeps filling the box", () => {
    const shape = resizeShape(
      pathToCustomShape(SHIELD)!,
      { width: 22, height: 25 },
      { width: 44, height: 25 },
    );
    const b = customShapeBounds(shape, { width: 44, height: 25 });
    expect(b.x).toBeCloseTo(0);
    expect(b.width).toBeCloseTo(44);
    expect(b.height).toBeCloseTo(25, 1);
  });
});
