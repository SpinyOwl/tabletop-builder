import {
  cellAt,
  cellCenter,
  cellKey,
  cellNeighbours,
  walk,
  type Cell,
  type Component,
  type GridNode,
  type GroupNode,
} from "@ttb/core";
import { fromNodeSpace, toNodeSpace } from "../canvas/nodeSpace";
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
    const cell = cellAt(grid, toNodeSpace(root, grid, p));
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
  return fromNodeSpace(root, hit.grid, cellCenter(hit.grid, hit.cell));
}
