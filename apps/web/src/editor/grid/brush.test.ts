import { describe, expect, it } from "vitest";
import { createNode, type GridNode, type GroupNode } from "@ttb/core";
import { toNodeSpace } from "../canvas/nodeSpace";
import { fillArea, gridAt, hasGrid, paintCell } from "./brush";
import { OFF } from "./terrains";

const square = (init: Record<string, unknown> = {}) =>
  createNode({ type: "grid", kind: "square", cols: 4, rows: 4, cell: 10, ...init }) as GridNode;
const rootOf = (...children: GridNode[]) =>
  createNode({ type: "group", children }) as unknown as GroupNode;

describe("map brush geometry", () => {
  it("maps component points into a moved and rotated grid", () => {
    const grid = square({ transform: { x: 100, y: 50, rotate: 90 } });
    const p = toNodeSpace(rootOf(grid), grid, { x: 125, y: 75 });
    expect(p.x).toBeCloseTo(25);
    expect(p.y).toBeCloseTo(15);
    const turned = toNodeSpace(rootOf(grid), grid, { x: 135, y: 55 });
    expect(turned.x).toBeCloseTo(5);
    expect(turned.y).toBeCloseTo(5);
  });

  it("finds the topmost grid cell under the pointer", () => {
    const below = square();
    const above = square({ transform: { x: 20, y: 0 } });
    expect(gridAt(rootOf(below, above), { x: 25, y: 5 })).toMatchObject({
      grid: { id: above.id },
      cell: { col: 0, row: 0 },
    });
    expect(gridAt(rootOf(below), { x: 45, y: 5 })).toBeUndefined();
    expect(hasGrid({ face: rootOf(below) } as never)).toBe(true);
  });
});

describe("painting cells", () => {
  it("paints terrain, switches cells off and keeps their names", () => {
    const grid = square({ cells: { "1,1": { label: "Castle", off: true } } });
    paintCell(grid, { col: 1, row: 1 }, "forest");
    expect(grid.cells["1,1"]).toEqual({ terrain: "forest", label: "Castle" });
    paintCell(grid, { col: 0, row: 0 }, OFF);
    expect(grid.cells["0,0"]).toEqual({ off: true });
  });

  it("fills the connected area of the same terrain", () => {
    const wall = { terrain: "water" };
    const grid = square({ cells: { "1,0": wall, "1,1": wall, "0,2": wall, "1,2": wall } });
    const area = fillArea(grid, { col: 0, row: 0 }).map((c) => `${c.col},${c.row}`);
    expect(area.sort()).toEqual(["0,0", "0,1"]);
    expect(fillArea(grid, { col: 1, row: 0 })).toHaveLength(4);
  });
});
