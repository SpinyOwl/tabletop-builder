import { describe, expect, it } from "vitest";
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

  it("keeps each card size on its own sheets and reports cards too big", () => {
    const mini = { width: 41, height: 63 };
    const huge = { width: 300, height: 400 };
    const { sheets, unfit } = imposeSheets([poker, mini, huge, poker], a4);
    expect(sheets.map((s) => s.placements.map((p) => p.item))).toEqual([[0, 3], [1]]);
    expect(unfit).toEqual([2]);
  });
});
