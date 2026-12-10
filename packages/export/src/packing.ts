import type { Mm, Shape, Size } from "@ttb/core";
import { fitGrid } from "./grid";

/** Shapes that nest closer than a grid: offset rows like a honeycomb. */
export type PackKind = "circle" | "hexPointy" | "hexFlat";

/** A cell's top-left corner and its place in the packing, relative to the paper. */
export interface PackedCell {
  x: Mm;
  y: Mm;
  /** Index along the line the cell sits on. */
  column: number;
  /** Index of the line (row, or column when the lines run down the page). */
  row: number;
}

export interface Packing {
  cells: PackedCell[];
  /** Longest line and number of lines. */
  columns: number;
  rows: number;
}

const SIN_60 = Math.sqrt(3) / 2;

/** How a shape of this size packs tightly, or undefined when a grid is as good. */
export function packKind(size: Size, shape: Shape | undefined): PackKind | undefined {
  if (shape?.kind === "ellipse" && size.width === size.height) return "circle";
  if (shape?.kind === "hex") return shape.orientation === "flat" ? "hexFlat" : "hexPointy";
  return undefined;
}

/** Distance between neighbouring lines when lines run along the cell's width. */
function lineStep(kind: PackKind, cell: Size, gap: Mm): Mm {
  if (kind === "circle") return (cell.width + gap) * SIN_60;
  return 0.75 * cell.height + gap * SIN_60;
}

/** How many cells of `size` fit along `length`, starting `shift` in. */
const fitLine = (length: Mm, size: Mm, gap: Mm, shift: Mm) =>
  length - shift < size ? 0 : Math.floor((length - shift + gap) / (size + gap));

/**
 * Offset lines along x in an area of `area` size: every other line is moved
 * half a step so the shapes nest. Positions are relative to the area, the
 * whole packing centred in it.
 */
function packLines(area: Size, cell: Size, gap: Mm, step: Mm): Packing {
  const pitch = cell.width + gap;
  const lines = area.height < cell.height ? 0 : Math.floor((area.height - cell.height) / step) + 1;
  const counts = [
    fitLine(area.width, cell.width, gap, 0),
    fitLine(area.width, cell.width, gap, pitch / 2),
  ];
  const usedWidth = (k: number) =>
    counts[k]! > 0 ? k * (pitch / 2) + counts[k]! * pitch - gap : 0;
  const width = lines > 1 ? Math.max(usedWidth(0), usedWidth(1)) : usedWidth(0);
  const height = lines > 0 ? (lines - 1) * step + cell.height : 0;
  const left = (area.width - width) / 2;
  const top = (area.height - height) / 2;
  const cells: PackedCell[] = [];
  for (let row = 0; row < lines; row++) {
    const odd = row % 2;
    for (let column = 0; column < counts[odd]!; column++) {
      cells.push({
        x: left + odd * (pitch / 2) + column * pitch,
        y: top + row * step,
        column,
        row,
      });
    }
  }
  return { cells, columns: Math.max(...counts), rows: lines };
}

const transpose = (s: Size): Size => ({ width: s.height, height: s.width });

/** The same packing with lines running down the area instead of across. */
function packColumns(area: Size, cell: Size, gap: Mm, step: Mm): Packing {
  const packed = packLines(transpose(area), transpose(cell), gap, step);
  return { ...packed, cells: packed.cells.map((c) => ({ ...c, x: c.y, y: c.x })) };
}

/** Offset lines for `kind`; circles try both directions and keep the fuller one. */
function honeycomb(kind: PackKind, area: Size, cell: Size, gap: Mm): Packing {
  if (kind === "hexPointy") return packLines(area, cell, gap, lineStep(kind, cell, gap));
  const down = packColumns(area, cell, gap, lineStep(kind, transpose(cell), gap));
  if (kind === "hexFlat") return down;
  const across = packLines(area, cell, gap, lineStep(kind, cell, gap));
  return across.cells.length >= down.cells.length ? across : down;
}

/**
 * Tight packing of `cell`-sized pieces (trim plus bleed) inside the paper
 * margins, or undefined when it holds no more than a plain grid. Neighbours
 * keep `gap` between their bleed outlines, so shapes never overlap.
 */
export function packSheet(
  kind: PackKind,
  paper: Size,
  cell: Size,
  margin: Mm,
  gap: Mm,
): Packing | undefined {
  const area = { width: paper.width - 2 * margin, height: paper.height - 2 * margin };
  const packed = honeycomb(kind, area, cell, gap);
  if (packed.cells.length <= fitGrid(paper, cell, margin, gap).perSheet) return undefined;
  const cells = packed.cells.map((c) => ({ ...c, x: c.x + margin, y: c.y + margin }));
  return { ...packed, cells };
}
