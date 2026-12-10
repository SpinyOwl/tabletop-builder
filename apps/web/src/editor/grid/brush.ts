import {
  cellAt,
  cellCenter,
  cellKey,
  cellNeighbours,
  nodePivot,
  walk,
  type Cell,
  type Component,
  type GridNode,
  type GroupNode,
} from "@ttb/core";
import { ancestorOffset } from "../commands";
import type { Pt } from "../canvas/geometry";
import { OFF } from "./terrains";

/** A map cell picked on the canvas: which grid, and where in it. */
export interface ActiveCell extends Cell {
  gridId: string;
}

/** True when either side of the component holds a grid. */
export function hasGrid(c: Component): boolean {
  let found = false;
  for (const root of [c.face, c.back]) {
    if (root) walk(root, (n) => void (found ||= n.type === "grid"));
  }
  return found;
}

/** A cell of one grid node, as hit by the pointer. */
export interface GridHit {
  grid: GridNode;
  cell: Cell;
}

const rotation = (t: GridNode["transform"], sign: 1 | -1) => {
  const a = (sign * t.rotate * Math.PI) / 180;
  return (x: number, y: number): Pt => ({
    x: x * Math.cos(a) - y * Math.sin(a),
    y: x * Math.sin(a) + y * Math.cos(a),
  });
};

/** Component point → the grid's own coordinates (group rotation ignored, as elsewhere in the editor). */
export function gridLocal(root: GroupNode, grid: GridNode, p: Pt): Pt {
  const o = ancestorOffset(root, grid.id);
  const t = grid.transform;
  const pivot = nodePivot(grid);
  const r = rotation(t, -1)(p.x - o.x - t.x - pivot.x, p.y - o.y - t.y - pivot.y);
  return { x: r.x / t.scaleX + pivot.x, y: r.y / t.scaleY + pivot.y };
}

/** The grid's own point → component coordinates; inverse of gridLocal. */
export function gridToComponent(root: GroupNode, grid: GridNode, p: Pt): Pt {
  const o = ancestorOffset(root, grid.id);
  const t = grid.transform;
  const pivot = nodePivot(grid);
  const r = rotation(t, 1)((p.x - pivot.x) * t.scaleX, (p.y - pivot.y) * t.scaleY);
  return { x: r.x + pivot.x + t.x + o.x, y: r.y + pivot.y + t.y + o.y };
}

/** Visible, unlocked grids, topmost first. */
function editableGrids(root: GroupNode): GridNode[] {
  const grids: GridNode[] = [];
  walk(root, (n) => {
    if (n.type === "grid" && n.visible && !n.locked) grids.push(n);
  });
  return grids.reverse();
}

/** The topmost grid cell under a component point, leaving out the `skip` nodes. */
export function gridAt(root: GroupNode, p: Pt, skip: readonly string[] = []): GridHit | undefined {
  for (const grid of editableGrids(root)) {
    if (skip.includes(grid.id)) continue;
    const cell = cellAt(grid, gridLocal(root, grid, p));
    if (cell) return { grid, cell };
  }
  return undefined;
}

/** What a cell holds for the brush: its terrain, OFF, or "" when bare. */
export function brushValueOf(grid: GridNode, cell: Cell): string {
  const c = grid.cells[cellKey(cell)];
  return c?.off ? OFF : (c?.terrain ?? "");
}

/** Paints one cell with a terrain, or switches it off with OFF; the label stays. */
export function paintCell(grid: GridNode, cell: Cell, brush: string): void {
  const key = cellKey(cell);
  const { label } = grid.cells[key] ?? {};
  const next = brush === OFF ? { off: true } : { terrain: brush };
  grid.cells[key] = label === undefined ? next : { ...next, label };
}

/** Cells connected to `start` that hold the same value (Shift + brush). */
export function fillArea(grid: GridNode, start: Cell): Cell[] {
  const value = brushValueOf(grid, start);
  const seen = new Set([cellKey(start)]);
  const queue = [start];
  // The array iterator also visits cells pushed while looping: a breadth-first walk.
  for (const current of queue) {
    for (const n of cellNeighbours(grid, current, false)) {
      const key = cellKey(n);
      if (seen.has(key) || brushValueOf(grid, n) !== value) continue;
      seen.add(key);
      queue.push(n);
    }
  }
  return queue;
}

/** Centre of a grid cell in component coordinates. */
export function cellCentreIn(root: GroupNode, hit: GridHit): Pt {
  return gridToComponent(root, hit.grid, cellCenter(hit.grid, hit.cell));
}
