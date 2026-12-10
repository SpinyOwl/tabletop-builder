import { describe, expect, it } from "vitest";
import { DEFAULT_TILING } from "@ttb/core";
import { imposeSheets, orientedPaper, type LayoutSettings } from "./imposition";

const a4: LayoutSettings = {
  paper: { width: 210, height: 297 },
  orientation: "portrait",
  margin: 5,
  gap: 0,
  bleed: 0,
};
const poker = { width: 63, height: 88 };

describe("orientedPaper", () => {
  it("turns the paper to the orientation", () => {
    expect(orientedPaper({ ...a4, orientation: "landscape" })).toEqual({ width: 297, height: 210 });
    expect(orientedPaper({ ...a4, paper: { width: 297, height: 210 } })).toEqual({
      width: 210,
      height: 297,
    });
  });
});

describe("imposeSheets", () => {
  it("puts 9 poker cards on an A4 sheet, centred, in reading order", () => {
    const { sheets, unfit } = imposeSheets(Array(10).fill(poker), a4);
    expect(unfit).toEqual([]);
    expect(sheets).toHaveLength(2);
    expect(sheets[0]).toMatchObject({ columns: 3, rows: 3, trim: poker });
    expect(sheets[0]!.placements[0]).toEqual({ item: 0, column: 0, row: 0, x: 10.5, y: 16.5 });
    expect(sheets[0]!.placements[4]).toMatchObject({
      item: 4,
      column: 1,
      row: 1,
      x: 73.5,
      y: 104.5,
    });
    expect(sheets[1]!.placements.map((p) => p.item)).toEqual([9]);
  });

  it("adds bleed around each card and gaps between cells", () => {
    const { sheets } = imposeSheets([poker, poker], { ...a4, bleed: 3, gap: 2 });
    const [first, second] = sheets[0]!.placements;
    expect(sheets[0]).toMatchObject({ columns: 2, rows: 3, bleed: 3 });
    expect(second!.x - first!.x).toBe(63 + 6 + 2);
    // grid width 2 × 69 + 2 = 140 → left edge 35, trim starts 3 mm in
    expect(first!.x).toBe(38);
  });

  it("keeps each card size on its own sheets and tiles cards too big", () => {
    const mini = { width: 41, height: 63 };
    const huge = { width: 300, height: 400 };
    const { sheets, unfit } = imposeSheets([poker, mini, huge, poker], a4);
    expect(sheets.map((s) => s.placements.map((p) => p.item))).toEqual([
      [0, 3],
      [1],
      [2],
      [2],
      [2],
      [2],
      [2],
    ]);
    expect(sheets[2]!.assembly?.tiles.map((t) => t.id)).toEqual(["A1", "A2", "B1", "B2"]);
    expect(sheets.slice(3).map((s) => s.tile?.id)).toEqual(["A1", "A2", "B1", "B2"]);
    expect(unfit).toEqual([]);
  });

  it("centres each tile on its sheet", () => {
    const { sheets } = imposeSheets([{ width: 300, height: 400 }], { ...a4, bleed: 3 });
    const { tile, placements, paper } = sheets[1]!;
    const left = placements[0]!.x + tile!.region.x;
    expect(left).toBeCloseTo((paper.width - tile!.region.width) / 2);
  });

  it("turns the paper for tiles when that needs fewer sheets", () => {
    const wide = { width: 560, height: 190 };
    const tiling = {
      join: "butt" as const,
      overlap: 0,
      marks: true,
      assembly: false,
      rotate: false,
      fullPage: false,
    };
    expect(imposeSheets([wide], { ...a4, tiling }).sheets).toHaveLength(3);
    const turned = imposeSheets([wide], { ...a4, tiling: { ...tiling, rotate: true } }).sheets;
    expect(turned).toHaveLength(2);
    expect(turned[0]!.paper).toEqual({ width: 297, height: 210 });
  });

  it("reports cards it can't tile", () => {
    const tiling = {
      join: "overlap" as const,
      overlap: 250,
      marks: true,
      assembly: true,
      rotate: false,
      fullPage: false,
    };
    expect(imposeSheets([{ width: 300, height: 400 }], { ...a4, tiling }).unfit).toEqual([0]);
  });

  it("gives a board its own page for print shops", () => {
    const board = { width: 457, height: 457 };
    const settings = { ...a4, bleed: 3, tiling: { ...DEFAULT_TILING, fullPage: true } };
    const { sheets, unfit } = imposeSheets([poker, board], settings);
    expect(unfit).toEqual([]);
    expect(sheets).toHaveLength(2);
    expect(sheets[1]).toMatchObject({ paper: { width: 463, height: 463 }, fullPage: true });
    expect(sheets[1]!.placements).toEqual([{ item: 1, column: 0, row: 0, x: 3, y: 3 }]);
  });
});
