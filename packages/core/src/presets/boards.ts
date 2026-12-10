import { gridSize } from "../grid/geometry";
import type { Component } from "../model/component";
import { createComponent, createGroup, createNode } from "../model/factory";
import type { GridNode, Node } from "../model/node";
import { PAPER_SIZES, type SizePreset } from "./sizes";

/** Common board sizes, mm: folding boards (18″ quad-fold, 20″, 10″) and paper. */
export const BOARD_SIZES = [
  { id: "quad457", label: "457 × 457", width: 457, height: 457 },
  { id: "sq508", label: "508 × 508", width: 508, height: 508 },
  { id: "sq254", label: "254 × 254", width: 254, height: 254 },
  { id: "a3", label: "A3", width: 297, height: 420 },
  { id: "a2", label: "A2", width: 420, height: 594 },
] as const satisfies readonly SizePreset[];

export type BoardKind = "hexMap" | "squareMap" | "scoreTrack" | "blank";

export interface BoardSpec {
  kind: BoardKind;
  name: string;
  width: number;
  height: number;
}

/** Space between the board edge and the map or track, mm. */
const MARGIN = 15;
/** Map cell across, mm: room for a standard 1″ piece. */
const CELL = 25;
/** Score track spaces along the top edge. */
const TRACK_SPACES_ACROSS = 16;
const PAPER = "#f4efe4";
const INK = "#5d5a52";

const at = (x: number, y: number) => ({ x, y, rotate: 0, scaleX: 1, scaleY: 1 });

/** The largest grid of `CELL` cells inside the margins, centred on the board. */
function mapGrid(kind: GridNode["kind"], w: number, h: number): Node {
  const base = {
    kind,
    cell: CELL,
    cols: 1,
    rows: 1,
    orientation: "pointy",
    offset: "odd",
  } as const;
  const fits = (cols: number, rows: number) => {
    const s = gridSize({ ...base, cols, rows });
    return s.w <= w - 2 * MARGIN && s.h <= h - 2 * MARGIN;
  };
  // Two rows first: shifted hex rows make the map half a cell wider.
  let cols = 1;
  let rows = fits(1, 2) ? 2 : 1;
  while (fits(cols + 1, rows)) cols++;
  while (fits(cols, rows + 1)) rows++;
  const s = gridSize({ ...base, cols, rows });
  return createNode({
    type: "grid",
    name: "Map",
    ...base,
    cols,
    rows,
    labels: "colrow",
    style: { stroke: INK },
    transform: at((w - s.w) / 2, (h - s.h) / 2),
  });
}

function scoreTrack(w: number, h: number): Node {
  const size = (w - 2 * MARGIN) / TRACK_SPACES_ACROSS;
  return createNode({
    type: "track",
    name: "Score track",
    w: w - 2 * MARGIN,
    h: h - 2 * MARGIN,
    size,
    transform: at(MARGIN, MARGIN),
  });
}

function content(kind: BoardKind, w: number, h: number): Node[] {
  if (kind === "hexMap") return [mapGrid("hex", w, h)];
  if (kind === "squareMap") return [mapGrid("square", w, h)];
  if (kind === "scoreTrack") return [scoreTrack(w, h)];
  return [];
}

/** A new board: paper background plus a fitted hex map, square map or score track. */
export function buildBoard({ kind, name, width, height }: BoardSpec): Component {
  const paper = createNode({
    type: "rect",
    name: "Background",
    w: width + 6,
    h: height + 6,
    style: { fill: PAPER },
    transform: at(-3, -3),
  });
  const face = createGroup([paper, ...content(kind, width, height)], "Face");
  return createComponent("board", { name, width, height, face });
}

/** Pages along one side when tiles overlap by `overlap`. */
const tilesAlong = (length: number, usable: number, overlap: number) =>
  length <= usable ? 1 : Math.ceil((length - overlap) / (usable - overlap));

/** Defaults of a new print profile: A4, 5 mm margins, 10 mm overlap, 3 mm bleed. */
const PRINT_HINT = { paper: PAPER_SIZES[0]!, margin: 5, overlap: 10, bleed: 3 };

/**
 * Sheets a board prints on when split into overlapping tiles with the default
 * print profile, the page turned whichever way needs fewer. A hint only:
 * export tiling decides.
 */
export function sheetsToPrint(width: number, height: number, settings = PRINT_HINT): number {
  const { paper, margin, overlap, bleed } = settings;
  const pw = paper.width - 2 * margin;
  const ph = paper.height - 2 * margin;
  const [w, h] = [width + 2 * bleed, height + 2 * bleed];
  const count = (a: number, b: number) => tilesAlong(w, a, overlap) * tilesAlong(h, b, overlap);
  return Math.min(count(pw, ph), count(ph, pw));
}
