import { DEFAULT_TILING, type Mm, type PrintProfile, type Size } from "@ttb/core";
import { fitGrid } from "./grid";
import { assemblySheet, type AssemblyMap } from "./boardAssembly";
import { tileComponent, type Tile } from "./tiling";

/** What the layout needs from a print profile; tiling defaults to the profile default. */
export type LayoutSettings = Pick<
  PrintProfile,
  "paper" | "orientation" | "margin" | "gap" | "bleed"
> &
  Partial<Pick<PrintProfile, "tiling">>;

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

const sizeKey = (s: Size) => `${s.width}x${s.height}`;

/** Item indices grouped by trim size, groups in order of first appearance. */
function groupBySize(items: readonly Size[]): number[][] {
  const groups = new Map<string, number[]>();
  items.forEach((size, i) => {
    const key = sizeKey(size);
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
 * `tiling.fullPage` gets one page of its own size.
 */
export function imposeSheets(items: readonly Size[], settings: LayoutSettings): Imposition {
  const paper = orientedPaper(settings);
  const sheets: Sheet[] = [];
  const unfit: number[] = [];
  for (const indices of groupBySize(items)) {
    const trim = items[indices[0]!]!;
    const cell = {
      width: trim.width + 2 * settings.bleed,
      height: trim.height + 2 * settings.bleed,
    };
    if (fitGrid(paper, cell, settings.margin, settings.gap).perSheet > 0) {
      sheets.push(...sheetsForGroup(indices, trim, paper, settings));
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
