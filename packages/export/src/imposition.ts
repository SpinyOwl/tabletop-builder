import type { Mm, PrintProfile, Size } from "@ttb/core";
import { fitGrid } from "./grid";

/** What the layout needs from a print profile. */
export type LayoutSettings = Pick<
  PrintProfile,
  "paper" | "orientation" | "margin" | "gap" | "bleed"
>;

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
}

export interface Imposition {
  sheets: Sheet[];
  /** Items larger than the printable area. */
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

/**
 * Lays cards out on sheets: each card in a cell of its trim size plus bleed,
 * cells `gap` apart, the grid centred inside the margins. Cards of different
 * sizes go on separate sheets, in the order their size first appears.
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
    if (fitGrid(paper, cell, settings.margin, settings.gap).perSheet === 0) unfit.push(...indices);
    else sheets.push(...sheetsForGroup(indices, trim, paper, settings));
  }
  return { sheets, unfit };
}
