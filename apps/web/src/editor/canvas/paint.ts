import {
  cellAt,
  cellKey,
  cellsWithin,
  findNode,
  type Cell,
  type GridNode,
  type Terrain,
} from "@ttb/core";
import { brushValueOf, fillArea, gridAt, paintCell, type GridHit } from "../grid/brush";
import { toNodeSpace } from "./nodeSpace";
import { OFF, effectiveBrush } from "../grid/terrains";
import { linkedTable, paintLinkedCell } from "../grid/linkedCells";
import type { BrushMode, BrushSize, Tool } from "../editorStore";
import { withRoot, type Drag, type PointerContext, type PointerInput } from "./pointer";

export type PaintDrag = Extract<Drag, { kind: "paint" }>;

/** The tools that paint cells: the brush and the cell eraser. */
export const isPaintTool = (tool: Tool) => tool === "brush" || tool === "cellEraser";
export const isMapTool = (tool: Tool) => isPaintTool(tool) || tool === "cellLabel";

/** Label tool: selects the grid and opens the clicked cell in the inspector. */
function pickCell(ctx: PointerContext, { grid, cell }: GridHit): void {
  ctx.editor.select([grid.id]);
  ctx.editor.setActiveCell({ gridId: grid.id, ...cell });
}

/** The terrain to paint with: OFF for the eraser, else the picked one or the first. */
export function paintValue(tool: Tool, brush: string, terrains: readonly Terrain[]) {
  return tool === "cellEraser" ? OFF : effectiveBrush(brush, terrains);
}

function paintCells(ctx: PointerContext, gridId: string, cells: Cell[]): void {
  ctx.update((d) => {
    const grid = findNode(withRoot(ctx, d), gridId) as GridNode | undefined;
    const brush = paintValue(ctx.editor.tool, ctx.editor.brush, d.terrains);
    if (!grid || brush === undefined) return;
    const table = linkedTable(d, grid);
    for (const cell of cells)
      if (table) paintLinkedCell(d, table, grid, cell, brush);
      else paintCell(grid, cell, brush);
  });
}

/** Alt picks and Shift fills whatever mode the bar is in. */
export function brushModeOf(
  mode: BrushMode,
  keys: { altKey: boolean; shiftKey: boolean },
): BrushMode {
  if (keys.altKey) return "pick";
  return keys.shiftKey ? "fill" : mode;
}

/** The cells a press on `cell` changes: the brush footprint, the filled area, or none for pick. */
export function strokeCells(grid: GridNode, cell: Cell, mode: BrushMode, size: BrushSize): Cell[] {
  if (mode === "pick") return [];
  return mode === "fill" ? fillArea(grid, cell) : cellsWithin(grid, cell, size - 1);
}

/** Pipette: the cell's terrain becomes the brush; the pick mode hands over to painting. */
function pickBrush(ctx: PointerContext, { grid, cell }: GridHit): void {
  const value = brushValueOf(grid, cell);
  if (value) ctx.editor.setBrush(value);
  if (ctx.editor.brushMode === "pick") ctx.editor.setBrushMode("paint");
}

/** Brush or eraser press: picks, fills the area or starts a stroke, as the mode says. */
export function startPaint(ctx: PointerContext, e: PointerInput): void {
  const hit = gridAt(ctx.root, e.p);
  if (!hit) return;
  const { grid, cell } = hit;
  if (ctx.editor.tool === "cellLabel") {
    pickCell(ctx, hit);
    return;
  }
  const mode = brushModeOf(ctx.editor.brushMode, e);
  if (mode === "pick") {
    pickBrush(ctx, hit);
    return;
  }
  const cells = strokeCells(grid, cell, mode, ctx.editor.brushSize);
  if (mode === "fill") {
    paintCells(ctx, grid.id, cells);
    return;
  }
  ctx.begin();
  paintCells(ctx, grid.id, cells);
  ctx.setDrag({ kind: "paint", gridId: grid.id, last: cellKey(cell) });
}

/** Paints the footprint around each new cell the pointer enters on the grid the stroke began on. */
export function dragPaint(ctx: PointerContext, drag: PaintDrag, e: PointerInput): void {
  const grid = findNode(ctx.root, drag.gridId) as GridNode | undefined;
  const cell = grid && cellAt(grid, toNodeSpace(ctx.root, grid, e.p));
  if (!cell || cellKey(cell) === drag.last) return;
  paintCells(ctx, drag.gridId, strokeCells(grid, cell, "paint", ctx.editor.brushSize));
  ctx.setDrag({ ...drag, last: cellKey(cell) });
}
