import { describe, expect, it } from "vitest";
import type { CustomShape, ShapePoint } from "../model/shape";
import { createNode, createTemplate } from "../model/factory";
import { fitTemplateToShape, moveHandle, movePoints, setPointType, snapPoint } from "./edit";

const corner = (x: number, y: number): ShapePoint => ({ x, y, type: "corner", radius: 0 });
const box = { width: 20, height: 10 };
const square = (): CustomShape => ({
  kind: "custom",
  mirror: "none",
  contours: [{ points: [corner(0, 0), corner(20, 0), corner(20, 10), corner(0, 10)] }],
});

describe("shape editing", () => {
  it("snaps to the grid step", () => {
    expect(snapPoint({ x: 1.26, y: -0.24 }, 0.5)).toEqual({ x: 1.5, y: -0 });
    expect(snapPoint({ x: 1.26, y: 2 }, 0)).toEqual({ x: 1.26, y: 2 });
  });

  it("moves points with their handles", () => {
    const s = square();
    s.contours[0]!.points[1]!.out = { x: 22, y: 2 };
    movePoints(s, [{ contour: 0, index: 1 }], { x: 1, y: 1 }, box);
    expect(s.contours[0]!.points[1]).toMatchObject({ x: 21, y: 1, out: { x: 23, y: 3 } });
  });

  it("keeps mirrored chain ends on the axis", () => {
    const half: CustomShape = {
      kind: "custom",
      mirror: "x",
      contours: [{ points: [corner(10, 0), corner(20, 5), corner(10, 10)] }],
    };
    movePoints(half, [{ contour: 0, index: 0 }], { x: 3, y: 2 }, box);
    expect(half.contours[0]!.points[0]).toMatchObject({ x: 10, y: 2 });
  });

  it("turns the opposite handle of a smooth point and mirrors a symmetric one", () => {
    const s = square();
    const p = s.contours[0]!.points[1]!;
    Object.assign(p, { type: "smooth", in: { x: 18, y: 0 }, out: { x: 24, y: 0 } });
    moveHandle(s, { contour: 0, index: 1 }, "out", { x: 20, y: 3 });
    expect(p.in!.x).toBeCloseTo(20);
    expect(p.in!.y).toBeCloseTo(-2);
    p.type = "symmetric";
    moveHandle(s, { contour: 0, index: 1 }, "out", { x: 20, y: 3 });
    expect(p.in!.y).toBeCloseTo(-3);
  });

  it("gives a point handles when it becomes smooth and drops them as a corner", () => {
    const s = square();
    const ref = { contour: 0, index: 1 };
    setPointType(s, ref, "smooth");
    const p = s.contours[0]!.points[1]!;
    expect(p.in).toBeDefined();
    expect(p.out).toBeDefined();
    const a = { x: p.in!.x - 20, y: p.in!.y };
    const b = { x: p.out!.x - 20, y: p.out!.y };
    expect(a.x * b.y - a.y * b.x).toBeCloseTo(0);
    setPointType(s, ref, "corner");
    expect(p.in).toBeUndefined();
  });

  it("fits the trim box to the outline's bounds", () => {
    const s = square();
    movePoints(
      s,
      [0, 1, 2, 3].map((index) => ({ contour: 0, index })),
      { x: 5, y: -2 },
      box,
    );
    const template = { width: 40, height: 40, shape: s };
    fitTemplateToShape(template);
    expect(template).toMatchObject({ width: 20, height: 10 });
    expect(s.contours[0]!.points[0]).toMatchObject({ x: 0, y: 0 });
  });

  it("moves the art with the outline so it stays on the shape", () => {
    const s = square();
    s.contours[0]!.points[0]!.x = -2.5;
    const t = createTemplate("card", { width: 20, height: 10 });
    t.face.children.push(createNode({ type: "rect", w: 5, h: 5 }));
    const template = { ...t, shape: s };
    const shift = fitTemplateToShape(template);
    expect(shift.x).toBe(2.5);
    expect(template.width).toBe(22.5);
    expect(template.face.children[0]!.transform.x).toBe(2.5);
  });
});
