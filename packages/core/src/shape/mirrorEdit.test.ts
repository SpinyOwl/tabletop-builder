import { describe, expect, it } from "vitest";
import type { CustomShape, ShapePoint } from "../model/shape";
import { customShapeBounds } from "./convert";
import { chainFromKeptLoop, mirrorKeptRegion, unmirrorShape } from "./mirrorEdit";

const corner = (x: number, y: number): ShapePoint => ({ x, y, type: "corner", radius: 0 });
const box = { width: 20, height: 10 };
const xy = (points: ShapePoint[]) => points.map((p) => [p.x, p.y]);

describe("mirror editing", () => {
  it("writes the mirror copies out as points", () => {
    const half: CustomShape = {
      kind: "custom",
      mirror: "x",
      contours: [{ points: [corner(10, 0), corner(0, 5), corner(10, 10)] }],
    };
    const full = unmirrorShape(half, box);
    expect(full.mirror).toBe("none");
    expect(xy(full.contours[0]!.points)).toEqual([
      [10, 0],
      [0, 5],
      [10, 10],
      [20, 5],
    ]);
  });

  it("keeps the left, top or top-left part of the box", () => {
    expect(mirrorKeptRegion("x", box)).toBe("M-100000 -100000H10V100000H-100000Z");
    expect(mirrorKeptRegion("xy", box)).toBe("M-100000 -100000H10V5H-100000Z");
  });

  it("turns a loop cut at the vertical axis into a chain from axis to axis", () => {
    const loop = [corner(0, 0), corner(10, 0), corner(10, 10), corner(0, 10)];
    const chain = chainFromKeptLoop(loop, "x", box)!;
    expect(xy(chain)).toEqual([
      [10, 10],
      [0, 10],
      [0, 0],
      [10, 0],
    ]);
    const shape: CustomShape = { kind: "custom", mirror: "x", contours: [{ points: chain }] };
    expect(customShapeBounds(shape, box)).toEqual({ x: 0, y: 0, width: 20, height: 10 });
  });

  it("drops the centre corner of a quarter for a two-axis mirror", () => {
    const quarter = [corner(0, 0), corner(10, 0), corner(10, 5), corner(0, 5)];
    const chain = chainFromKeptLoop(quarter, "xy", box)!;
    expect(xy(chain)).toEqual([
      [0, 5],
      [0, 0],
      [10, 0],
    ]);
    const shape: CustomShape = { kind: "custom", mirror: "xy", contours: [{ points: chain }] };
    expect(customShapeBounds(shape, box)).toEqual({ x: 0, y: 0, width: 20, height: 10 });
    // The whole rectangle, without a slit along an axis: either way round.
    const rectangle = [
      [0, 5],
      [0, 0],
      [10, 0],
      [20, 0],
      [20, 5],
      [20, 10],
      [10, 10],
      [0, 10],
    ];
    expect(xy(unmirrorShape(shape, box).contours[0]!.points)).toEqual(rectangle);
    const reversed: CustomShape = { ...shape, contours: [{ points: [...chain].reverse() }] };
    expect(unmirrorShape(reversed, box).contours[0]!.points).toHaveLength(8);
  });

  it("gives nothing for a loop that never reaches the axis", () => {
    const loop = [corner(0, 0), corner(5, 0), corner(5, 5)];
    expect(chainFromKeptLoop(loop, "x", box)).toBeUndefined();
  });
});
