import type { Mm, Size, Tiling } from "@ttb/core";

/** A rectangle in a component's coordinates: origin at the trim corner, bleed negative. */
export interface Region {
  x: Mm;
  y: Mm;
  width: Mm;
  height: Mm;
}

/** One piece of a component too large for the sheet. */
export interface Tile {
  /** Row letter + column number, as on the assembly map: A1, A2, B1… */
  id: string;
  column: number;
  row: number;
  columns: number;
  rows: number;
  /** Part of the component printed on this tile, bleed included at the outer edges. */
  region: Region;
  /** Width of the glue strip at the right and bottom edges (0: none), mm. */
  glue: { right: Mm; bottom: Mm };
  /** Draw the glue strips, registration marks and the tile's name. */
  marks: boolean;
}

/** Where tiles start along one axis and how long each is. */
interface AxisSplit {
  count: number;
  size: Mm;
  starts: Mm[];
}

/**
 * Splits `length` (bleed included, starting at `-bleed`) into equal pieces no
 * longer than `available`, each overlapping the next by `overlap`.
 */
export function splitAxis(
  length: Mm,
  bleed: Mm,
  available: Mm,
  overlap: Mm,
): AxisSplit | undefined {
  if (available <= overlap) return undefined;
  const count = Math.max(1, Math.ceil((length - overlap) / (available - overlap) - 1e-9));
  const size = (length + (count - 1) * overlap) / count;
  const starts = Array.from({ length: count }, (_, i) => -bleed + i * (size - overlap));
  return { count, size, starts };
}

/** "A1" for the first row and column; rows past Z continue AA, AB… */
export function tileId(row: number, column: number): string {
  const letters = (n: number): string =>
    (n >= 26 ? letters(Math.floor(n / 26) - 1) : "") + String.fromCharCode(65 + (n % 26));
  return `${letters(row)}${column + 1}`;
}

const overlapOf = (tiling: Tiling) => (tiling.join === "overlap" ? tiling.overlap : 0);

/**
 * Tiles covering a component of `trim` size plus `bleed`, each fitting `available`
 * (the paper's printable area). Undefined when the overlap leaves no room.
 */
export function tileComponent(
  trim: Size,
  bleed: Mm,
  available: Size,
  tiling: Tiling,
): Tile[] | undefined {
  const overlap = overlapOf(tiling);
  const xs = splitAxis(trim.width + 2 * bleed, bleed, available.width, overlap);
  const ys = splitAxis(trim.height + 2 * bleed, bleed, available.height, overlap);
  if (!xs || !ys) return undefined;
  return ys.starts.flatMap((y, row) =>
    xs.starts.map((x, column) => ({
      id: tileId(row, column),
      column,
      row,
      columns: xs.count,
      rows: ys.count,
      region: { x, y, width: xs.size, height: ys.size },
      glue: {
        right: column < xs.count - 1 ? overlap : 0,
        bottom: row < ys.count - 1 ? overlap : 0,
      },
      marks: tiling.marks,
    })),
  );
}
