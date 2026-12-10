import { describe, expect, it } from "vitest";
import type { Size } from "@ttb/core";
import { packKind, packSheet, type PackedCell } from "./packing";
import { imposeSheets, type LayoutSettings } from "./imposition";

const a4 = { width: 210, height: 297 };
const circle = { kind: "ellipse" } as const;
const hexPointy = { kind: "hex", orientation: "pointy" } as const;
const hexFlat = { kind: "hex", orientation: "flat" } as const;

const centre = (c: PackedCell, cell: Size) => ({
  x: c.x + cell.width / 2,
  y: c.y + cell.height / 2,
});

/** Smallest distance between the centres of any two cells. */
function closest(cells: PackedCell[], cell: Size): number {
  let best = Infinity;
  for (let i = 0; i < cells.length; i++) {
    for (let j = i + 1; j < cells.length; j++) {
      const a = centre(cells[i]!, cell);
      const b = centre(cells[j]!, cell);
      best = Math.min(best, Math.hypot(a.x - b.x, a.y - b.y));
    }
  }
  return best;
}

const inside = (cells: PackedCell[], cell: Size, paper: Size, margin: number) =>
  cells.every(
    (c) =>
      c.x >= margin - 1e-9 &&
      c.y >= margin - 1e-9 &&
      c.x + cell.width <= paper.width - margin + 1e-9 &&
      c.y + cell.height <= paper.height - margin + 1e-9,
  );

describe("packKind", () => {
  it("packs circles and hexes, leaves rectangles and ovals to the grid", () => {
    expect(packKind({ width: 25, height: 25 }, circle)).toBe("circle");
    expect(packKind({ width: 30, height: 20 }, circle)).toBeUndefined();
    expect(packKind({ width: 30, height: 34.6 }, hexPointy)).toBe("hexPointy");
    expect(packKind({ width: 34.6, height: 30 }, hexFlat)).toBe("hexFlat");
    expect(packKind({ width: 25, height: 25 }, { kind: "rect" })).toBeUndefined();
    expect(packKind({ width: 25, height: 25 }, undefined)).toBeUndefined();
  });
});

describe("packSheet", () => {
  it("fits 60 circles of ⌀25 with 3 mm bleed on A4 where a grid holds 54", () => {
    const cell = { width: 31, height: 31 };
    const packed = packSheet("circle", a4, cell, 5, 0)!;
    expect(packed.cells).toHaveLength(60);
    expect(inside(packed.cells, cell, a4, 5)).toBe(true);
    expect(closest(packed.cells, cell)).toBeCloseTo(31, 6);
  });

  it("keeps the gap between circle outlines", () => {
    const cell = { width: 31, height: 31 };
    const packed = packSheet("circle", a4, cell, 5, 2)!;
    expect(closest(packed.cells, cell)).toBeCloseTo(33, 6);
  });

  it("nests pointy hexes edge to edge in offset rows", () => {
    const cell = { width: 30, height: 60 / Math.sqrt(3) };
    const packed = packSheet("hexPointy", a4, cell, 5, 0)!;
    expect(inside(packed.cells, cell, a4, 5)).toBe(true);
    expect(closest(packed.cells, cell)).toBeCloseTo(30, 6);
    const rows = new Set(packed.cells.map((c) => c.y));
    expect(packed.rows).toBe(rows.size);
    expect(packed.cells[packed.columns]!.x - packed.cells[0]!.x).toBeCloseTo(15, 6);
  });

  it("nests flat hexes in offset columns", () => {
    const cell = { width: 60 / Math.sqrt(3), height: 30 };
    const packed = packSheet("hexFlat", a4, cell, 5, 0)!;
    expect(inside(packed.cells, cell, a4, 5)).toBe(true);
    expect(closest(packed.cells, cell)).toBeCloseTo(30, 6);
  });

  it("gives up when offset lines hold no more than a grid", () => {
    expect(packSheet("circle", a4, { width: 150, height: 150 }, 5, 0)).toBeUndefined();
  });
});

describe("imposeSheets with shapes", () => {
  const settings: LayoutSettings = {
    paper: a4,
    orientation: "portrait",
    margin: 5,
    gap: 0,
    bleed: 3,
  };
  const token = { width: 25, height: 25, shape: circle };

  it("packs round tokens tightly by default, without crop marks", () => {
    const { sheets } = imposeSheets(Array(61).fill(token), settings);
    expect(sheets.map((s) => s.placements.length)).toEqual([60, 1]);
    expect(sheets[0]!.packed).toBe(true);
  });

  it("uses the card grid when the profile asks for it", () => {
    const { sheets } = imposeSheets(Array(61).fill(token), { ...settings, packing: "grid" });
    expect(sheets.map((s) => s.placements.length)).toEqual([54, 7]);
    expect(sheets[0]!.packed).toBeUndefined();
  });

  it("keeps round and square tokens of one size on separate sheets", () => {
    const square = { width: 25, height: 25, shape: { kind: "rect" } as const };
    const { sheets } = imposeSheets([token, square, token], settings);
    expect(sheets.map((s) => s.placements.map((p) => p.item))).toEqual([[0, 2], [1]]);
  });
});
