import type { Point } from "../model/common";

/** What the cell maths needs from a grid node; absent options mean pointy, odd, rect. */
export interface GridGeometry {
  kind: "square" | "hex";
  cols: number;
  rows: number;
  /** Square side, or the distance between a hex's opposite flat sides. */
  cell: number;
  orientation?: "pointy" | "flat";
  offset?: "odd" | "even";
  shape?: "rect" | "hexagon";
}

/** A cell in offset coordinates, the way the grid is drawn and labelled (0-based). */
export interface Cell {
  col: number;
  row: number;
}

const SQRT3 = Math.sqrt(3);

/** Key of a cell in `GridNode.cells`. */
export const cellKey = ({ col, row }: Cell): string => `${col},${row}`;

export function parseCellKey(key: string): Cell | undefined {
  const m = /^(\d+),(\d+)$/.exec(key);
  return m ? { col: Number(m[1]), row: Number(m[2]) } : undefined;
}

const isFlat = (g: GridGeometry) => g.kind === "hex" && g.orientation === "flat";
/** Circumradius of a hex whose opposite flat sides are `cell` apart. */
const hexRadius = (g: GridGeometry) => g.cell / SQRT3;

/** True when the row (pointy) or column (flat) at `index` is pushed half a cell along. */
function isShifted(g: GridGeometry, index: number): boolean {
  const odd = index % 2 === 1;
  return g.offset === "even" ? !odd : odd;
}

/** Whether any row (pointy) or column (flat) of `count` is shifted. */
function anyShifted(g: GridGeometry, count: number): boolean {
  return g.offset === "even" ? count >= 1 : count >= 2;
}

/** Width and height of the whole grid in mm. */
export function gridSize(g: GridGeometry): { w: number; h: number } {
  const { cols, rows, cell } = g;
  if (g.kind === "square") return { w: cols * cell, h: rows * cell };
  const r = hexRadius(g);
  const along = 2 * r + (Math.max(1, isFlat(g) ? cols : rows) - 1) * 1.5 * r;
  if (isFlat(g)) return { w: along, h: rows * cell + (anyShifted(g, cols) ? cell / 2 : 0) };
  return { w: cols * cell + (anyShifted(g, rows) ? cell / 2 : 0), h: along };
}

/** Centre of a cell in the grid's own coordinates (origin at its top-left). */
export function cellCenter(g: GridGeometry, { col, row }: Cell): Point {
  const { cell } = g;
  if (g.kind === "square") return { x: (col + 0.5) * cell, y: (row + 0.5) * cell };
  const r = hexRadius(g);
  if (isFlat(g)) {
    return { x: r + col * 1.5 * r, y: (row + 0.5 + (isShifted(g, col) ? 0.5 : 0)) * cell };
  }
  return { x: (col + 0.5 + (isShifted(g, row) ? 0.5 : 0)) * cell, y: r + row * 1.5 * r };
}

/** Corners of a cell, clockwise from the top (pointy) or left (flat, square: top-left). */
export function cellPolygon(g: GridGeometry, cell: Cell): Point[] {
  const c = cellCenter(g, cell);
  if (g.kind === "square") {
    const h = g.cell / 2;
    return [
      { x: c.x - h, y: c.y - h },
      { x: c.x + h, y: c.y - h },
      { x: c.x + h, y: c.y + h },
      { x: c.x - h, y: c.y + h },
    ];
  }
  const r = hexRadius(g);
  const start = isFlat(g) ? Math.PI : -Math.PI / 2;
  return Array.from({ length: 6 }, (_, i) => {
    const a = start + (Math.PI / 3) * i;
    return { x: c.x + r * Math.cos(a), y: c.y + r * Math.sin(a) };
  });
}

const fmt = (v: number) => String(Math.round(v * 1000) / 1000);

/** A cell's outline as SVG path data. */
export function cellPath(g: GridGeometry, cell: Cell): string {
  return `M${cellPolygon(g, cell)
    .map((p) => `${fmt(p.x)} ${fmt(p.y)}`)
    .join("L")}Z`;
}

/** Axial hex coordinates (Red Blob Games), the basis of neighbours and distance. */
export function toAxial(g: GridGeometry, { col, row }: Cell): { q: number; r: number } {
  const parity = (i: number) => (isShifted(g, i) ? 1 : 0) - (g.offset === "even" ? 1 : 0);
  if (isFlat(g)) return { q: col, r: row - (col - parity(col)) / 2 };
  return { q: col - (row - parity(row)) / 2, r: row };
}

export function fromAxial(g: GridGeometry, { q, r }: { q: number; r: number }): Cell {
  if (isFlat(g)) {
    const shift = (isShifted(g, q) ? 1 : 0) - (g.offset === "even" ? 1 : 0);
    return { col: q, row: r + (q - shift) / 2 };
  }
  const shift = (isShifted(g, r) ? 1 : 0) - (g.offset === "even" ? 1 : 0);
  return { col: q + (r - shift) / 2, row: r };
}

function hexDistance(g: GridGeometry, a: Cell, b: Cell): number {
  const p = toAxial(g, a);
  const q = toAxial(g, b);
  const dq = p.q - q.q;
  const dr = p.r - q.r;
  return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2;
}

/**
 * Steps between two cells: hex steps on hex grids; on square grids orthogonal
 * steps, or king's moves with `diagonals`.
 */
export function cellDistance(g: GridGeometry, a: Cell, b: Cell, diagonals = false): number {
  if (g.kind === "hex") return hexDistance(g, a, b);
  const dc = Math.abs(a.col - b.col);
  const dr = Math.abs(a.row - b.row);
  return diagonals ? Math.max(dc, dr) : dc + dr;
}

/** Centre cell and radius of a hexagon-shaped hex map. */
function hexagonBounds(g: GridGeometry) {
  const centre = { col: Math.floor((g.cols - 1) / 2), row: Math.floor((g.rows - 1) / 2) };
  return { centre, radius: Math.floor((Math.min(g.cols, g.rows) - 1) / 2) };
}

/** True for cells that exist: inside cols × rows and, for a hexagon map, inside the hexagon. */
export function inGrid(g: GridGeometry, cell: Cell): boolean {
  const { col, row } = cell;
  if (!Number.isInteger(col) || !Number.isInteger(row)) return false;
  if (col < 0 || row < 0 || col >= g.cols || row >= g.rows) return false;
  if (g.kind !== "hex" || g.shape !== "hexagon") return true;
  const { centre, radius } = hexagonBounds(g);
  return hexDistance(g, centre, cell) <= radius;
}

/** Every existing cell, row by row. */
export function gridCells(g: GridGeometry): Cell[] {
  const cells: Cell[] = [];
  for (let row = 0; row < g.rows; row++)
    for (let col = 0; col < g.cols; col++) if (inGrid(g, { col, row })) cells.push({ col, row });
  return cells;
}

const HEX_DIRECTIONS = [
  [1, 0],
  [1, -1],
  [0, -1],
  [-1, 0],
  [-1, 1],
  [0, 1],
] as const;
const SQUARE_DIRECTIONS = [
  [1, 0],
  [0, -1],
  [-1, 0],
  [0, 1],
] as const;
const DIAGONALS = [
  [1, -1],
  [-1, -1],
  [-1, 1],
  [1, 1],
] as const;

/** Existing cells next to a cell (with `diagonals`, also corner neighbours on square grids). */
export function cellNeighbours(g: GridGeometry, cell: Cell, diagonals = false): Cell[] {
  if (g.kind === "hex") {
    const a = toAxial(g, cell);
    return HEX_DIRECTIONS.map(([dq, dr]) => fromAxial(g, { q: a.q + dq, r: a.r + dr })).filter(
      (c) => inGrid(g, c),
    );
  }
  const dirs = diagonals ? [...SQUARE_DIRECTIONS, ...DIAGONALS] : SQUARE_DIRECTIONS;
  return dirs
    .map(([dc, dr]) => ({ col: cell.col + dc, row: cell.row + dr }))
    .filter((c) => inGrid(g, c));
}

/**
 * Existing cells at most `radius` steps from a cell: hex steps on hex grids,
 * king's moves on square ones (a 3 × 3 block at radius 1). A brush footprint.
 */
export function cellsWithin(g: GridGeometry, cell: Cell, radius: number): Cell[] {
  const cells: Cell[] = [];
  for (let row = cell.row - radius; row <= cell.row + radius; row++)
    for (let col = cell.col - radius; col <= cell.col + radius; col++) {
      const c = { col, row };
      if (inGrid(g, c) && cellDistance(g, cell, c, true) <= radius) cells.push(c);
    }
  return cells;
}

function insidePolygon(p: Point, poly: Point[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i]!;
    const b = poly[j]!;
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) {
      inside = !inside;
    }
  }
  return inside;
}

/** Nearest cell centre around a rough guess: hex cells are the regions nearest their centres. */
function nearestCell(g: GridGeometry, p: Point, guess: Cell): Cell {
  let best = guess;
  let bestD = Infinity;
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      const c = { col: guess.col + dc, row: guess.row + dr };
      const o = cellCenter(g, c);
      const d = Math.hypot(o.x - p.x, o.y - p.y);
      if (d < bestD) [best, bestD] = [c, d];
    }
  }
  return best;
}

/** The existing cell under a point in grid coordinates, if any. */
export function cellAt(g: GridGeometry, p: Point): Cell | undefined {
  let cell: Cell;
  if (g.kind === "square") {
    cell = { col: Math.floor(p.x / g.cell), row: Math.floor(p.y / g.cell) };
  } else {
    const step = 1.5 * hexRadius(g);
    const guess = isFlat(g)
      ? { col: Math.round((p.x - hexRadius(g)) / step), row: Math.floor(p.y / g.cell) }
      : { col: Math.floor(p.x / g.cell), row: Math.round((p.y - hexRadius(g)) / step) };
    cell = nearestCell(g, p, guess);
    if (!insidePolygon(p, cellPolygon(g, cell))) return undefined;
  }
  return inGrid(g, cell) ? cell : undefined;
}
