import { describe, expect, it } from "vitest";
import { createNode } from "../model/factory";
import { customShapeBounds } from "./convert";
import { figureShape, fitShapeInto, isFigure } from "./import";
import { svgElementPathData } from "./svgShapes";

const box = { width: 100, height: 100 };
const attrs = (a: Record<string, string>) => (name: string) => a[name] ?? null;

describe("shape import", () => {
  it("takes a rotated rectangle's corners with its corner radius", () => {
    const rect = createNode({
      type: "rect",
      w: 10,
      h: 4,
      style: { radius: 1 },
      transform: { x: 5, y: 5, rotate: 90, scaleX: 1, scaleY: 1 },
    });
    const shape = figureShape(rect)!;
    expect(shape.contours[0]!.points.every((p) => p.radius === 1)).toBe(true);
    const b = customShapeBounds({ ...shape, contours: shape.contours }, box);
    expect(b.width).toBeCloseTo(4, 2);
    expect(b.height).toBeCloseTo(10, 2);
    expect(b.x).toBeCloseTo(8, 2);
  });

  it("applies the groups a figure sits in", () => {
    const ellipse = createNode({ type: "ellipse", w: 6, h: 6 });
    const group = createNode({
      type: "group",
      transform: { x: 10, y: 20, rotate: 0, scaleX: 1, scaleY: 1 },
    });
    const b = customShapeBounds(figureShape(ellipse, [group])!, box);
    expect(b.x).toBeCloseTo(10, 2);
    expect(b.y).toBeCloseTo(20, 2);
  });

  it("knows which nodes are figures", () => {
    expect(isFigure(createNode({ type: "path", d: "M0 0L1 1Z" }))).toBe(true);
    expect(isFigure(createNode({ type: "group" }))).toBe(false);
  });

  it("fits an imported outline into the box, keeping proportions", () => {
    const rect = figureShape(createNode({ type: "rect", w: 200, h: 100 }))!;
    const fitted = fitShapeInto(rect, { width: 50, height: 50 });
    expect(customShapeBounds(fitted, box)).toEqual({ x: 0, y: 0, width: 50, height: 25 });
  });

  it("reads SVG shape elements as path data", () => {
    expect(svgElementPathData("rect", attrs({ x: "1", width: "2", height: "3" }))).toBe(
      "M1 0H3V3H1Z",
    );
    expect(svgElementPathData("polygon", attrs({ points: "0,0 4,0 2,3" }))).toBe("M0 0L4 0L2 3Z");
    expect(svgElementPathData("circle", attrs({ cx: "5", cy: "5", r: "5" }))).toMatch(/^M0 5A5 5/);
    expect(svgElementPathData("circle", attrs({ r: "0" }))).toBe("");
    expect(svgElementPathData("text", attrs({}))).toBe("");
  });
});
