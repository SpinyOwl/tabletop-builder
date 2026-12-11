import { cellAt, cellKey, findNode, type Cell, type GridNode, type Project } from "@ttb/core";
import { brushValueOf, fillArea, gridAt, paintCell, type GridHit } from "../grid/brush";
import { toNodeSpace } from "./nodeSpace";
import { OFF, effectiveBrush } from "../grid/terrains";
import { linkedTable, paintLinkedCell } from "../grid/linkedCells";
import type { Tool } from "../editorStore";
import { withRoot, type Drag, type PointerContext, type PointerInput } from "./pointer";

export type PaintDrag = Extract<Drag, { kind: "paint" }>;

export const isMapTool = (tool: Tool) =>
  tool === "brush" || tool === "cellEraser" || tool === "cellLabel";

/** Label tool: selects the grid and opens the clicked cell in the inspector. */
function pickCell(ctx: PointerContext, { grid, cell }: GridHit): void {
  ctx.editor.select([grid.id]);
  ctx.editor.setActiveCell({ gridId: grid.id, ...cell });
}

/** The terrain to paint with: OFF for the eraser, else the picked one or the first. */
function brushOf(ctx: PointerContext, d: Project): string | undefined {
  if (ctx.editor.tool === "cellEraser") return OFF;
  return effectiveBrush(ctx.editor.brush, d.terrains);
}

function paintCells(ctx: PointerContext, gridId: string, cells: Cell[]): void {
  ctx.update((d) => {
    const grid = findNode(withRoot(ctx, d), gridId) as GridNode | undefined;
    const brush = brushOf(ctx, d);
    if (!grid || brush === undefined) return;
    const table = linkedTable(d, grid);
    for (const cell of cells)
      if (table) paintLinkedCell(d, table, grid, cell, brush);
      else paintCell(grid, cell, brush);
  });
}

/** Brush or eraser press: Alt picks the cell's terrain, Shift fills its area, else paint starts. */
export function startPaint(ctx: PointerContext, e: PointerInput): void {
  const hit = gridAt(ctx.root, e.p);
  if (!hit) return;
  const { grid, cell } = hit;
  if (ctx.editor.tool === "cellLabel") {
    pickCell(ctx, hit);
    return;
  }
  if (e.altKey) {
    const value = brushValueOf(grid, cell);
    if (value) ctx.editor.setBrush(value);
    return;
  }
  if (e.shiftKey) {
    paintCells(ctx, grid.id, fillArea(grid, cell));
    return;
  }
  ctx.begin();
  paintCells(ctx, grid.id, [cell]);
  ctx.setDrag({ kind: "paint", gridId: grid.id, last: cellKey(cell) });
}

/** Paints each new cell the pointer enters on the grid the stroke began on. */
export function dragPaint(ctx: PointerContext, drag: PaintDrag, e: PointerInput): void {
  const grid = findNode(ctx.root, drag.gridId) as GridNode | undefined;
  const cell = grid && cellAt(grid, toNodeSpace(ctx.root, grid, e.p));
  if (!cell || cellKey(cell) === drag.last) return;
  paintCells(ctx, drag.gridId, [cell]);
  ctx.setDrag({ ...drag, last: cellKey(cell) });
}
