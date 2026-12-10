import { describe, expect, it } from "vitest";
import { backSheet, printPages, type DuplexSettings } from "./duplex";
import type { Sheet } from "./imposition";

const sheet: Sheet = {
  paper: { width: 210, height: 297 },
  trim: { width: 63, height: 88 },
  bleed: 0,
  columns: 3,
  rows: 3,
  placements: [{ item: 0, column: 0, row: 0, x: 10.5, y: 16.5 }],
};
const duplex: DuplexSettings = { enabled: true, flip: "long", offsetX: 0, offsetY: 0 };

describe("backSheet", () => {
  it("mirrors left-right for a long-edge flip on portrait paper", () => {
    expect(backSheet(sheet, duplex).placements[0]).toMatchObject({ x: 136.5, y: 16.5 });
  });

  it("mirrors top-bottom for a short-edge flip on portrait paper", () => {
    const back = backSheet(sheet, { ...duplex, flip: "short" });
    expect(back.placements[0]).toMatchObject({ x: 10.5, y: 192.5 });
  });

  it("mirrors top-bottom for a long-edge flip on landscape paper", () => {
    const wide = { ...sheet, paper: { width: 297, height: 210 } };
    expect(backSheet(wide, duplex).placements[0]).toMatchObject({ x: 10.5, y: 105.5 });
  });

  it("adds the calibration offset", () => {
    const back = backSheet(sheet, { ...duplex, offsetX: 0.5, offsetY: -1 });
    expect(back.placements[0]).toMatchObject({ x: 137, y: 15.5 });
  });
});

describe("printPages", () => {
  it("follows each front with its back when duplex is on", () => {
    const pages = printPages([sheet, sheet], duplex);
    expect(pages.map((p) => p.side)).toEqual(["front", "back", "front", "back"]);
  });

  it("prints no backs for the tiles of a large board", () => {
    const tile = {
      id: "A1",
      column: 0,
      row: 0,
      columns: 2,
      rows: 1,
      region: { x: 0, y: 0, width: 100, height: 88 },
      glue: { right: 10, bottom: 0 },
      marks: false,
    };
    expect(printPages([{ ...sheet, tile }], duplex).map((p) => p.side)).toEqual(["front"]);
  });

  it("prints fronts only when duplex is off", () => {
    expect(printPages([sheet], { ...duplex, enabled: false })).toEqual([{ sheet, side: "front" }]);
  });
});
