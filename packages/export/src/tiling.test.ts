import { describe, expect, it } from "vitest";
import { DEFAULT_TILING } from "@ttb/core";
import { splitAxis, tileComponent, tileId } from "./tiling";

const a4Printable = { width: 200, height: 287 };

describe("splitAxis", () => {
  it("keeps one piece when the length fits", () => {
    expect(splitAxis(150, 3, 200, 10)).toEqual({ count: 1, size: 150, starts: [-3] });
  });

  it("splits into equal overlapping pieces no longer than the space", () => {
    // 506 mm with 10 mm overlap in 200 mm: ⌈496 / 190⌉ = 3 pieces of 175.33
    const split = splitAxis(506, 3, 200, 10)!;
    expect(split.count).toBe(3);
    expect(split.size).toBeCloseTo(175.333, 3);
    expect(split.starts.map((s) => +s.toFixed(3))).toEqual([-3, 162.333, 327.667]);
    expect(split.starts[2]! + split.size).toBeCloseTo(503);
  });

  it("meets edge to edge without overlap", () => {
    expect(splitAxis(400, 0, 200, 0)).toEqual({ count: 2, size: 200, starts: [0, 200] });
  });

  it("gives up when the overlap leaves no room", () => {
    expect(splitAxis(500, 0, 10, 10)).toBeUndefined();
  });
});

describe("tileId", () => {
  it("names rows by letters and columns by numbers", () => {
    expect(tileId(0, 0)).toBe("A1");
    expect(tileId(1, 2)).toBe("B3");
    expect(tileId(26, 0)).toBe("AA1");
  });
});

describe("tileComponent", () => {
  it("splits a 500 × 500 board with 3 mm bleed into 3 × 2 A4 tiles", () => {
    const tiles = tileComponent({ width: 500, height: 500 }, 3, a4Printable, DEFAULT_TILING)!;
    expect(tiles.map((t) => t.id)).toEqual(["A1", "A2", "A3", "B1", "B2", "B3"]);
    expect(tiles[0]).toMatchObject({ column: 0, row: 0, columns: 3, rows: 2 });
    expect(tiles[0]!.region).toMatchObject({ x: -3, y: -3, height: 258 });
    expect(tiles[0]!.glue).toEqual({ right: 10, bottom: 10 });
    expect(tiles[5]!.glue).toEqual({ right: 0, bottom: 0 });
  });

  it("has no glue strips when tiles butt", () => {
    const tiles = tileComponent({ width: 380, height: 200 }, 0, a4Printable, {
      ...DEFAULT_TILING,
      join: "butt",
    })!;
    expect(tiles.map((t) => [t.region.x, t.region.width, t.glue.right])).toEqual([
      [0, 190, 0],
      [190, 190, 0],
    ]);
  });
});
