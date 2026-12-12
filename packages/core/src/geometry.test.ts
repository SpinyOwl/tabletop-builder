import { describe, expect, it } from "vitest";
import { createGroup, createNode } from "./model/factory";
import { nodeBounds, nodeSize, snap } from "./geometry";
import { gridSize } from "./grid/geometry";

const T = (x: number, y: number, rotate = 0) => ({ x, y, rotate, scaleX: 1, scaleY: 1 });

describe("geometry", () => {
  it("bounds of a translated rect", () => {
    expect(nodeBounds(createNode({ type: "rect", w: 10, h: 4, transform: T(2, 3) }))).toEqual({
      x: 2,
      y: 3,
      w: 10,
      h: 4,
    });
  });

  it("bounds of a rect rotated 90° around its centre", () => {
    const b = nodeBounds(createNode({ type: "rect", w: 10, h: 4, transform: T(0, 0, 90) }));
    expect(b.x).toBeCloseTo(3);
    expect(b.y).toBeCloseTo(-3);
    expect(b.w).toBeCloseTo(4);
    expect(b.h).toBeCloseTo(10);
  });

  it("html block size is its box", () => {
    expect(nodeSize(createNode({ type: "html", w: 30, h: 12 }))).toEqual({ w: 30, h: 12 });
  });

  it("path size reads arcs and H/V commands as geometry, not as plain numbers", () => {
    const rounded = "M3 0H60A3 3 0 0 1 63 3V85A3 3 0 0 1 60 88H3A3 3 0 0 1 0 85V3A3 3 0 0 1 3 0Z";
    expect(nodeSize(createNode({ type: "path", d: rounded }))).toEqual({ w: 63, h: 88 });
    const line = nodeSize(createNode({ type: "dieline", kind: "fold", d: "M0 0H40" }));
    expect(line).toEqual({ w: 40, h: 0 });
  });

  it("group size covers its children", () => {
    const g = createGroup([
      createNode({ type: "rect", w: 5, h: 5, transform: T(10, 0) }),
      createNode({ type: "ellipse", w: 2, h: 2, transform: T(0, 20) }),
    ]);
    expect(nodeSize(g)).toEqual({ w: 15, h: 22 });
  });

  it("repeat row width", () => {
    const pip = createNode({ type: "ellipse", w: 3, h: 3 });
    expect(nodeSize(createNode({ type: "repeat", child: pip, count: 4, spacing: 1 }))).toEqual({
      w: 15,
      h: 3,
    });
  });

  it("hex grid size", () => {
    const s = gridSize({ kind: "hex", cols: 2, rows: 2, cell: Math.sqrt(3) });
    expect(s.w).toBeCloseTo(2 * Math.sqrt(3) + Math.sqrt(3) / 2);
    expect(s.h).toBeCloseTo(3.5);
  });

  it("snaps", () => {
    expect(snap(3.26, 0.5)).toBe(3.5);
    expect(snap(3.26, 0)).toBe(3.26);
  });
});
