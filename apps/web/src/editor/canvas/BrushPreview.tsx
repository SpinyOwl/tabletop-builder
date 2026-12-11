import { cellPolygon, type Cell, type GridNode, type GroupNode, type Terrain } from "@ttb/core";
import { useEditor } from "../editorStore";
import { gridAt } from "../grid/brush";
import type { Pt } from "./geometry";
import { fromNodeSpace } from "./nodeSpace";
import { paintValue, strokeCells } from "./paint";

interface Props {
  root: GroupNode;
  at: Pt | null;
  terrains: readonly Terrain[];
  px: number;
}

/** Outlines of the cells as one path in component coordinates. */
function cellsPath(root: GroupNode, grid: GridNode, cells: Cell[]): string {
  const ring = (cell: Cell) =>
    cellPolygon(grid, cell)
      .map((p) => fromNodeSpace(root, grid, p))
      .map((p) => `${p.x} ${p.y}`)
      .join("L");
  return cells.map((c) => `M${ring(c)}Z`).join("");
}

/** The cells a brush or eraser press would change, ghosted in the brush colour under the pointer. */
export function BrushPreview({ root, at, terrains, px }: Props) {
  const tool = useEditor((s) => s.tool);
  const brush = useEditor((s) => s.brush);
  const mode = useEditor((s) => s.brushMode);
  const size = useEditor((s) => s.brushSize);
  const painting = tool === "brush" || tool === "cellEraser";
  const hit = painting && at ? gridAt(root, at) : undefined;
  if (!hit) return null;
  const cells = strokeCells(hit.grid, hit.cell, mode, size);
  if (!cells.length) return null;
  const value = paintValue(tool, brush, terrains);
  const fill = terrains.find((x) => x.id === value)?.fill ?? "none";
  return (
    <path
      className="brush-preview"
      d={cellsPath(root, hit.grid, cells)}
      fill={fill}
      strokeWidth={1.5 * px}
      pointerEvents="none"
    />
  );
}
