import { describe, expect, it } from "vitest";
import type { CustomShape, ShapePoint } from "../model/shape";
import { customShapePath } from "./customPath";
import {
  appendPoint,
  deletePoints,
  editableSegmentCount,
  insertPoint,
  nearestSegmentSpot,
  pullHandles,
} from "./pointsEdit";
import { boxBetween, primitiveContour } from "./primitives";

const corner = (x: number, y: number): ShapePoint => ({ x, y, type: "corner", radius: 0 });
const box = { width: 20, height: 10 };
const square = (): CustomShape => ({
  kind: "custom",
  mirror: "none",
  contours: [{ points: [corner(0, 0), corner(20, 0), corner(20, 10), corner(0, 10)] }],
});

describe("point editing", () => {
  it("finds the nearest spot on the outline, closing segment included", () => {
    expect(nearestSegmentSpot(square(), { x: 5, y: 0.4 })).toMatchObject({ index: 0 });
    expect(nearestSegmentSpot(square(), { x: 0.3, y: 5 })).toMatchObject({ index: 3, t: 0.5 });
  });

  it("skips the closing segment when a mirror draws it", () => {
    const half = { ...square(), mirror: "x" as const };
    expect(editableSegmentCount(half, 0)).toBe(3);
    expect(nearestSegmentSpot(half, { x: 0.3, y: 5 })?.index).not.toBe(3);
  });

  it("inserts a corner into a straight segment", () => {
    const s = square();
    const ref = insertPoint(s, { contour: 0, index: 0, t: 0.25, distance: 0 });
    expect(ref).toEqual({ contour: 0, index: 1 });
    expect(s.contours[0]!.points[1]).toEqual(corner(5, 0));
  });

  it("inserts a smooth point into a curve without changing its path", () => {
    const s: CustomShape = { kind: "custom", mirror: "none", contours: [] };
    s.contours.push(primitiveContour("ellipse", { x: 0, y: 0, width: 20, height: 10 }));
    insertPoint(s, { contour: 0, index: 0, t: 0.5, distance: 0 });
    const points = s.contours[0]!.points;
    expect(points).toHaveLength(5);
    const p = points[1]!;
    expect(p.type).toBe("smooth");
    // The 45° point of the ellipse, with handles on one line through it.
    expect(p.x).toBeCloseTo(10 + 10 * Math.SQRT1_2, 2);
    expect(p.y).toBeCloseTo(5 - 5 * Math.SQRT1_2, 2);
    const cross = (p.in!.x - p.x) * (p.out!.y - p.y) - (p.in!.y - p.y) * (p.out!.x - p.x);
    expect(cross).toBeCloseTo(0, 6);
    expect(customShapePath(s, box)).toMatch(/^M10 0C/);
  });

  it("deletes points and drops contours left with one point, but never the last contour", () => {
    const s = square();
    s.contours.push({ points: [corner(1, 1), corner(2, 1)] });
    expect(deletePoints(s, [{ contour: 1, index: 0 }])).toBe(true);
    expect(s.contours).toHaveLength(1);
    const refs = [0, 1, 2].map((index) => ({ contour: 0, index }));
    expect(deletePoints(s, refs)).toBe(false);
    expect(s.contours[0]!.points).toHaveLength(4);
  });

  it("appends pen points and pulls symmetric handles", () => {
    const s = square();
    const ref = appendPoint(s, 0, { x: -5, y: 5 });
    pullHandles(s, ref, { x: -5, y: 8 });
    expect(s.contours[0]!.points[4]).toMatchObject({
      type: "symmetric",
      in: { x: -5, y: 2 },
      out: { x: -5, y: 8 },
    });
  });
});

describe("primitives", () => {
  it("normalises a box dragged in any direction and squares it on request", () => {
    expect(boxBetween({ x: 10, y: 10 }, { x: 4, y: 7 })).toEqual({
      x: 4,
      y: 7,
      width: 6,
      height: 3,
    });
    expect(boxBetween({ x: 0, y: 0 }, { x: 4, y: -2 }, true)).toEqual({
      x: 0,
      y: -4,
      width: 4,
      height: 4,
    });
  });

  it("draws a rectangle, an ellipse and a polygon in the box", () => {
    const b = { x: 0, y: 0, width: 20, height: 10 };
    expect(primitiveContour("rect", b).points.map((p) => [p.x, p.y])).toEqual([
      [0, 0],
      [20, 0],
      [20, 10],
      [0, 10],
    ]);
    expect(primitiveContour("ellipse", b).points[0]).toMatchObject({ x: 10, y: 0 });
    const hex = primitiveContour("polygon", b, 6).points;
    expect(hex).toHaveLength(6);
    expect(hex[0]).toMatchObject({ x: 10, y: 0 });
    expect(primitiveContour("polygon", b, 99).points).toHaveLength(24);
  });
});
