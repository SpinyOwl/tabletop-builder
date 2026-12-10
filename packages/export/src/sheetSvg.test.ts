import { describe, expect, it } from "vitest";
import { h, toSvgString } from "@ttb/render-svg";
import type { Sheet } from "./imposition";
import { cropMarks } from "./marks";
import { sheetSvg } from "./sheetSvg";

const sheet: Sheet = {
  paper: { width: 210, height: 297 },
  trim: { width: 63, height: 88 },
  bleed: 3,
  columns: 2,
  rows: 1,
  placements: [
    { item: 0, column: 0, row: 0, x: 40, y: 50 },
    { item: 1, column: 1, row: 0, x: 109, y: 50 },
  ],
};
const art = h("svg", {}, h("rect", { id: "art", width: 63, height: 88 }));

describe("sheetSvg", () => {
  it("draws a paper-sized page with each card moved and clipped to its cell", () => {
    const svg = toSvgString(
      sheetSvg(sheet, [art, undefined], { cropMarks: false, idPrefix: "s_" }),
    );
    expect(svg).toContain('width="210mm" height="297mm" viewBox="0 0 210 297"');
    expect(svg).toContain('<g transform="translate(40 50)">');
    expect(svg).toContain('<clipPath id="s_cell0"><rect x="-3" y="-3" width="69" height="94"/>');
    expect(svg.match(/id="art"/g)).toHaveLength(1);
    expect(svg).not.toContain("<line");
  });

  it("adds crop marks when asked", () => {
    expect(toSvgString(sheetSvg(sheet, [art, art], { cropMarks: true }))).toContain("<line");
  });

  it("leaves crop marks off a packed sheet: its shapes are cut along their outlines", () => {
    const packed = { ...sheet, packed: true };
    expect(toSvgString(sheetSvg(packed, [art, art], { cropMarks: true }))).not.toContain("<line");
  });
});

describe("cropMarks", () => {
  it("marks every distinct trim edge on all four margins, clear of the bleed", () => {
    const lines = cropMarks(sheet).children as { attrs: Record<string, number> }[];
    // x edges 40, 103, 109, 172 (top + bottom) and y edges 50, 138 (left + right)
    expect(lines).toHaveLength(4 * 2 + 2 * 2);
    expect(lines[0]!.attrs).toEqual({ x1: 40, y1: 42, x2: 40, y2: 46 });
    const leftOfFirstRow = lines[8]!.attrs;
    expect(leftOfFirstRow).toEqual({ x1: 32, y1: 50, x2: 36, y2: 50 });
  });

  it("clips a tile to its region and marks only its cut lines", () => {
    const tile = {
      id: "A2",
      column: 1,
      row: 0,
      columns: 2,
      rows: 1,
      region: { x: 90, y: -3, width: 100, height: 106 },
      glue: { right: 0, bottom: 0 },
      marks: false,
    };
    const tiled: Sheet = {
      ...sheet,
      trim: { width: 190, height: 100 },
      placements: [{ item: 0, column: 0, row: 0, x: -35, y: 95.5 }],
      tile,
    };
    const svg = toSvgString(sheetSvg(tiled, [art], { cropMarks: true }));
    expect(svg).toContain('<rect x="90" y="-3" width="100" height="106"/>');
    // cut at the tile's left edge (inside the board) and at the board's trim on the right
    const marks = toSvgString(cropMarks(tiled));
    expect(marks).toContain('x1="55"');
    expect(marks).toContain('x1="155"');
    expect(marks).not.toContain('x1="52"');
  });
});
