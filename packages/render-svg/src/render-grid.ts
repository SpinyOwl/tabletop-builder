import {
  cellCenter,
  cellKey,
  cellLabel,
  cellPath,
  gridCells,
  withTableCells,
  type Cell,
  type GridNode,
  type Terrain,
} from "@ttb/core";
import { h, type SvgEl } from "./el";
import { paintAttrs, paintColor, type RenderState } from "./state";

const INK = "#1b1b1f";
/** Sizes and offsets as fractions of the cell. */
const COORD = { size: 0.2, lift: 0.28 };
const NAME = { size: 0.22, drop: 0.34 };
const ICON = 0.42;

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

/** The cell's own name ("Castle"), under its centre. */
function cellName(node: GridNode, cell: Cell): SvgEl | null {
  const text = node.cells[cellKey(cell)]?.label;
  if (!text) return null;
  const c = cellCenter(node, cell);
  return h(
    "text",
    {
      x: c.x,
      y: c.y + node.cell * NAME.drop,
      "text-anchor": "middle",
      "font-size": node.cell * NAME.size,
      "font-weight": 700,
    },
    text,
  );
}

function terrainOf(node: GridNode, cell: Cell, s: RenderState): Terrain | undefined {
  const id = node.cells[cellKey(cell)]?.terrain;
  return id === undefined ? undefined : s.ctx.terrains.get(id);
}

/** A cell's outline, filled with its terrain's colour when it has one. */
function cellShape(node: GridNode, cell: Cell, s: RenderState): SvgEl {
  const terrain = terrainOf(node, cell, s);
  const fill = terrain ? paintColor(terrain.fill, s.paint) : undefined;
  return h("path", { d: cellPath(node, cell), fill });
}

/** The terrain's icon in the middle of the cell. */
function terrainIcon(node: GridNode, cell: Cell, s: RenderState): SvgEl | null {
  const code = terrainOf(node, cell, s)?.icon;
  const asset = code === undefined ? undefined : s.ctx.icons.get(code);
  const href = asset === undefined || s.paint !== "normal" ? undefined : s.ctx.assetHref(asset);
  if (!href) return null;
  const size = node.cell * ICON;
  const c = cellCenter(node, cell);
  return h("image", { href, x: c.x - size / 2, y: c.y - size / 2, width: size, height: size });
}

/** Cells that exist and are not switched off. */
export function visibleCells(node: GridNode): Cell[] {
  return gridCells(node).filter((c) => !node.cells[cellKey(c)]?.off);
}

const present = (e: SvgEl | null): e is SvgEl => !!e;

/** The grid with its linked table's cells filled in. */
function shownGrid(node: GridNode, s: RenderState): GridNode {
  const table = node.cellsTable === undefined ? undefined : s.ctx.tables.get(node.cellsTable);
  return withTableCells(node, table, [...s.ctx.terrains.values()]);
}

export function renderGrid(grid: GridNode, s: RenderState): SvgEl {
  const node = shownGrid(grid, s);
  const attrs = paintAttrs({ stroke: INK, strokeWidth: 0.25, ...node.style }, s.paint);
  const cells = visibleCells(node);
  const shapes = cells.map((c) => cellShape(node, c, s));
  const icons = cells.map((c) => terrainIcon(node, c, s)).filter(present);
  const texts = cells.flatMap((c) => [coordinate(node, c), cellName(node, c)]).filter(present);
  const textGroup = texts.length
    ? h("g", { fill: attrs.stroke ?? INK, "font-family": "Noto Sans" }, ...texts)
    : null;
  return h("g", {}, h("g", attrs, ...shapes), ...icons, textGroup);
}
