import {
  cellCenter,
  cellLabel,
  cellPath,
  gridCells,
  cellKey,
  type Cell,
  type GridNode,
} from "@ttb/core";
import { h, type SvgEl } from "./el";
import { paintAttrs, type RenderState } from "./state";

const INK = "#1b1b1f";
/** Coordinate size and lift as fractions of the cell. */
const COORD = { size: 0.2, lift: 0.28 };

function coordinate(node: GridNode, cell: Cell): SvgEl | null {
  const text = cellLabel(node, cell, node.labels);
  if (!text) return null;
  const c = cellCenter(node, cell);
  const y = c.y - node.cell * COORD.lift;
  return h(
    "text",
    { x: c.x, y, "text-anchor": "middle", "font-size": node.cell * COORD.size },
    text,
  );
}

/** Cells that exist and are not switched off. */
export function visibleCells(node: GridNode): Cell[] {
  return gridCells(node).filter((c) => !node.cells[cellKey(c)]?.off);
}

export function renderGrid(node: GridNode, s: RenderState): SvgEl {
  const attrs = paintAttrs({ stroke: INK, strokeWidth: 0.25, ...node.style }, s.paint);
  const cells = visibleCells(node);
  const shapes = cells.map((c) => h("path", { d: cellPath(node, c) }));
  const coords = cells.map((c) => coordinate(node, c)).filter((e): e is SvgEl => !!e);
  const coordGroup = coords.length
    ? h("g", { fill: attrs.stroke ?? INK, "font-family": "Noto Sans" }, ...coords)
    : null;
  return h("g", {}, h("g", attrs, ...shapes), coordGroup);
}
