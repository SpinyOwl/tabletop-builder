import { DEFAULT_TILING, type Mm, type PrintProfile, type Shape, type Size } from "@ttb/core";
import { fitGrid } from "./grid";
import { packKind, packSheet, type PackKind } from "./packing";
import { assemblySheet, type AssemblyMap } from "./boardAssembly";
import { tileComponent, type Tile } from "./tiling";

/** What the layout needs from a print profile; tiling defaults to the profile default. */
export type LayoutSettings = Pick<
  PrintProfile,
  "paper" | "orientation" | "margin" | "gap" | "bleed"
> &
  Partial<Pick<PrintProfile, "tiling" | "packing">>;

/** What is laid out: a trim size and, for tight packing, the outline shape. */
export interface ImposeItem extends Size {
  shape?: Shape | undefined;
}

/** One card on a sheet: `x`, `y` is the top-left corner of its trim box. */
export interface Placement {
  /** Index into the items given to `imposeSheets`. */
  item: number;
  column: number;
  row: number;
  x: Mm;
  y: Mm;
}

export interface Sheet {
  paper: Size;
  /** Trim size of every card on this sheet. */
  trim: Size;
  bleed: Mm;
  columns: number;
  rows: number;
  placements: Placement[];
  /** Set when the sheet holds one piece of a component larger than the paper. */
  tile?: Tile;
  /** Set on the assembly page of a tiled component: its art scaled, with the tile map. */
  assembly?: AssemblyMap;
  /** Set when the paper is the component's own size, bleed included (for print shops). */
  fullPage?: boolean;
  /** Set when shapes are packed in offset lines: no straight cuts, so no crop marks. */
  packed?: boolean;
}

export interface Imposition {
  sheets: Sheet[];
  /** Items that can't be printed: larger than the paper with no room for tiles. */
  unfit: number[];
}

/** Paper size turned to the profile's orientation. */
export function orientedPaper({
  paper,
  orientation,
}: Pick<LayoutSettings, "paper" | "orientation">): Size {
  const long = Math.max(paper.width, paper.height);
  const short = Math.min(paper.width, paper.height);
  return orientation === "landscape"
    ? { width: long, height: short }
    : { width: short, height: long };
}

/** Items share a sheet when they have the same size and pack the same way. */
const groupKey = (item: ImposeItem) =>
  `${item.width}x${item.height}:${packKind(item, item.shape) ?? "grid"}`;

/** Item indices grouped by trim size and packing, groups in order of first appearance. */
function groupBySize(items: readonly ImposeItem[]): number[][] {
  const groups = new Map<string, number[]>();
  items.forEach((item, i) => {
    const key = groupKey(item);
    groups.set(key, [...(groups.get(key) ?? []), i]);
  });
  return [...groups.values()];
}

function sheetsForGroup(
  indices: number[],
  trim: Size,
  paper: Size,
  settings: LayoutSettings,
): Sheet[] {
  const { margin, gap, bleed } = settings;
  const cell = { width: trim.width + 2 * bleed, height: trim.height + 2 * bleed };
  const { columns, rows, perSheet } = fitGrid(paper, cell, margin, gap);
  const used = (n: number, size: Mm) => n * size + (n - 1) * gap;
  const left = (paper.width - used(columns, cell.width)) / 2;
  const top = (paper.height - used(rows, cell.height)) / 2;
  const sheets: Sheet[] = [];
  for (let start = 0; start < indices.length; start += perSheet) {
    const placements = indices.slice(start, start + perSheet).map((item, k) => {
      const column = k % columns;
      const row = Math.floor(k / columns);
      const x = left + column * (cell.width + gap) + bleed;
      const y = top + row * (cell.height + gap) + bleed;
      return { item, column, row, x, y };
    });
    sheets.push({ paper, trim, bleed, columns, rows, placements });
  }
  return sheets;
}

/** Sheets of shapes packed in offset lines, or undefined when a grid holds as many. */
function packedSheets(
  indices: number[],
  trim: Size,
  kind: PackKind,
  paper: Size,
  settings: LayoutSettings,
): Sheet[] | undefined {
  const { margin, gap, bleed } = settings;
  const cell = { width: trim.width + 2 * bleed, height: trim.height + 2 * bleed };
  const packing = packSheet(kind, paper, cell, margin, gap);
  if (!packing) return undefined;
  const { cells, columns, rows } = packing;
  const sheets: Sheet[] = [];
  for (let start = 0; start < indices.length; start += cells.length) {
    const placements = indices.slice(start, start + cells.length).map((item, k) => {
      const { x, y, column, row } = cells[k]!;
      return { item, column, row, x: x + bleed, y: y + bleed };
    });
    sheets.push({ paper, trim, bleed, columns, rows, placements, packed: true });
  }
  return sheets;
}

/** Tight packing when the profile asks for it and the shape nests, else the plain grid. */
function gridOrPacked(
  indices: number[],
  item: ImposeItem,
  paper: Size,
  settings: LayoutSettings,
): Sheet[] {
  const trim = { width: item.width, height: item.height };
  const kind = (settings.packing ?? "tight") === "tight" ? packKind(item, item.shape) : undefined;
  const packed = kind && packedSheets(indices, trim, kind, paper, settings);
  return packed || sheetsForGroup(indices, trim, paper, settings);
}

/** One sheet per tile, the tile centred on the paper. */
function tileSheet(item: number, trim: Size, tile: Tile, paper: Size, bleed: Mm): Sheet {
  const { region } = tile;
  const x = (paper.width - region.width) / 2 - region.x;
  const y = (paper.height - region.height) / 2 - region.y;
  return {
    paper,
    trim,
    bleed,
    columns: 1,
    rows: 1,
    placements: [{ item, column: 0, row: 0, x, y }],
    tile,
  };
}

const printable = (paper: Size, margin: Mm): Size => ({
  width: paper.width - 2 * margin,
  height: paper.height - 2 * margin,
});

/** Tiles of one item on the given paper, or undefined if they can't fit. */
function tilesOn(paper: Size, trim: Size, settings: LayoutSettings) {
  const tiling = settings.tiling ?? DEFAULT_TILING;
  const tiles = tileComponent(trim, settings.bleed, printable(paper, settings.margin), tiling);
  return tiles && { paper, tiles };
}

/** Tiles on the profile's paper or, with `rotate`, on the turned paper when that needs fewer. */
function bestTiling(trim: Size, settings: LayoutSettings) {
  const paper = orientedPaper(settings);
  const own = tilesOn(paper, trim, settings);
  if (!settings.tiling?.rotate) return own;
  const turned = tilesOn({ width: paper.height, height: paper.width }, trim, settings);
  if (!own || (turned && turned.tiles.length < own.tiles.length)) return turned;
  return own;
}

/** Sheets for items too large for one sheet: each split into tiles, after its assembly page if asked. */
function tiledSheets(indices: number[], trim: Size, settings: LayoutSettings): Sheet[] | undefined {
  const tiling = bestTiling(trim, settings);
  if (!tiling) return undefined;
  const withAssembly = (settings.tiling ?? DEFAULT_TILING).assembly;
  return indices.flatMap((item) => {
    const tiles = tiling.tiles.map((tile) =>
      tileSheet(item, trim, tile, tiling.paper, settings.bleed),
    );
    return withAssembly ? [assemblySheet(tiles), ...tiles] : tiles;
  });
}

/** One page per item, the size of its trim plus bleed. */
function fullPageSheets(indices: number[], trim: Size, bleed: Mm): Sheet[] {
  const paper = { width: trim.width + 2 * bleed, height: trim.height + 2 * bleed };
  return indices.map((item) => ({
    paper,
    trim,
    bleed,
    columns: 1,
    rows: 1,
    placements: [{ item, column: 0, row: 0, x: bleed, y: bleed }],
    fullPage: true,
  }));
}

/**
 * Lays cards out on sheets: each card in a cell of its trim size plus bleed,
 * cells `gap` apart, the grid centred inside the margins. Cards of different
 * sizes go on separate sheets, in the order their size first appears. A card
 * larger than the printable area is split into tiles, one per sheet, or with
 * `tiling.fullPage` gets one page of its own size. Circles and hexes pack
 * tighter in offset lines unless the profile's `packing` is "grid".
 */
export function imposeSheets(items: readonly ImposeItem[], settings: LayoutSettings): Imposition {
  const paper = orientedPaper(settings);
  const sheets: Sheet[] = [];
  const unfit: number[] = [];
  for (const indices of groupBySize(items)) {
    const item = items[indices[0]!]!;
    const trim = { width: item.width, height: item.height };
    const cell = {
      width: trim.width + 2 * settings.bleed,
      height: trim.height + 2 * settings.bleed,
    };
    if (fitGrid(paper, cell, settings.margin, settings.gap).perSheet > 0) {
      sheets.push(...gridOrPacked(indices, item, paper, settings));
      continue;
    }
    if (settings.tiling?.fullPage) {
      sheets.push(...fullPageSheets(indices, trim, settings.bleed));
      continue;
    }
    const tiles = tiledSheets(indices, trim, settings);
    if (tiles) sheets.push(...tiles);
    else unfit.push(...indices);
  }
  return { sheets, unfit };
}
