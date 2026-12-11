import { describe, expect, it } from "vitest";
import {
  cellAt,
  cellCenter,
  cellDistance,
  cellNeighbours,
  cellPolygon,
  cellsWithin,
  fromAxial,
  gridCells,
  gridSize,
  inGrid,
  parseCellKey,
  cellKey,
  toAxial,
  type GridGeometry,
} from "./geometry";

const S3 = Math.sqrt(3);
const pointy: GridGeometry = { kind: "hex", cols: 4, rows: 4, cell: S3 };
const flat: GridGeometry = { ...pointy, orientation: "flat" };
const square: GridGeometry = { kind: "square", cols: 3, rows: 2, cell: 10 };
const sorted = (cells: { col: number; row: number }[]) => cells.map(cellKey).sort();

describe("grid size and centres", () => {
  it("measures square and hex grids", () => {
    expect(gridSize(square)).toEqual({ w: 30, h: 20 });
    // Pointy, cell √3 → radius 1: 4 rows = 2 + 3 · 1.5; odd rows push half a cell.
    const p = gridSize(pointy);
    expect(p.w).toBeCloseTo(4 * S3 + S3 / 2);
    expect(p.h).toBeCloseTo(6.5);
    const f = gridSize(flat);
    expect(f.w).toBeCloseTo(6.5);
    expect(f.h).toBeCloseTo(4 * S3 + S3 / 2);
  });

  it("shifts odd rows (pointy) or columns (flat) by default, even ones on request", () => {
    expect(cellCenter(pointy, { col: 0, row: 1 }).x).toBeCloseTo(S3);
    expect(cellCenter({ ...pointy, offset: "even" }, { col: 0, row: 0 }).x).toBeCloseTo(S3);
    expect(cellCenter(flat, { col: 1, row: 0 }).y).toBeCloseTo(S3);
    expect(cellCenter(square, { col: 2, row: 1 })).toEqual({ x: 25, y: 15 });
  });

  it("puts pointy hex vertices up and down, flat ones left and right", () => {
    const [top] = cellPolygon(pointy, { col: 0, row: 0 });
    expect(top!.x).toBeCloseTo(S3 / 2);
    expect(top!.y).toBeCloseTo(0);
    const [left] = cellPolygon(flat, { col: 0, row: 0 });
    expect(left!.x).toBeCloseTo(0);
  });
});

describe("axial coordinates", () => {
  it("round-trips every cell in all four layouts", () => {
    for (const g of [
      pointy,
      flat,
      { ...pointy, offset: "even" as const },
      { ...flat, offset: "even" as const },
    ]) {
      for (const c of gridCells(g)) expect(fromAxial(g, toAxial(g, c))).toEqual(c);
    }
  });

  it("matches Red Blob Games odd-r", () => {
    expect(toAxial(pointy, { col: 1, row: 3 })).toEqual({ q: 0, r: 3 });
  });
});

describe("neighbours and distance", () => {
  it("gives six hex neighbours inside the grid", () => {
    expect(sorted(cellNeighbours(pointy, { col: 1, row: 1 }))).toEqual(
      sorted([
        { col: 0, row: 1 },
        { col: 2, row: 1 },
        { col: 1, row: 0 },
        { col: 2, row: 0 },
        { col: 1, row: 2 },
        { col: 2, row: 2 },
      ]),
    );
    expect(cellNeighbours(pointy, { col: 0, row: 0 })).toHaveLength(2);
  });

  it("gives four or eight square neighbours", () => {
    expect(cellNeighbours(square, { col: 1, row: 0 })).toHaveLength(3);
    expect(cellNeighbours(square, { col: 1, row: 0 }, true)).toHaveLength(5);
  });

  it("counts hex steps and square steps", () => {
    expect(cellDistance(pointy, { col: 0, row: 0 }, { col: 3, row: 3 })).toBe(5);
    expect(cellDistance(square, { col: 0, row: 0 }, { col: 2, row: 1 })).toBe(3);
    expect(cellDistance(square, { col: 0, row: 0 }, { col: 2, row: 1 }, true)).toBe(2);
  });
});

describe("cells within a radius", () => {
  const big = (g: GridGeometry): GridGeometry => ({ ...g, cols: 9, rows: 9 });
  const centre = { col: 4, row: 4 };

  it("grows a hex brush to 1, 7 and 19 cells in either orientation and offset", () => {
    for (const g of [pointy, flat, { ...flat, offset: "even" as const }].map(big)) {
      expect([0, 1, 2].map((r) => cellsWithin(g, centre, r).length)).toEqual([1, 7, 19]);
      expect(sorted(cellsWithin(g, centre, 1))).toEqual(
        sorted([centre, ...cellNeighbours(g, centre)]),
      );
    }
  });

  it("grows a square brush to 1, 9 and 25 cells", () => {
    expect([0, 1, 2].map((r) => cellsWithin(big(square), centre, r).length)).toEqual([1, 9, 25]);
  });

  it("leaves out cells beyond the edge", () => {
    expect(cellsWithin(square, { col: 0, row: 0 }, 1)).toHaveLength(4);
    expect(cellsWithin(pointy, { col: 0, row: 0 }, 1)).toHaveLength(3);
  });
});

describe("cell under a point", () => {
  it("finds the cell whose shape holds the point", () => {
    for (const g of [pointy, flat, square]) {
      for (const c of gridCells(g)) expect(cellAt(g, cellCenter(g, c))).toEqual(c);
    }
  });

  it("is empty outside the grid and in the corner gaps of a hex row", () => {
    expect(cellAt(square, { x: 31, y: 5 })).toBeUndefined();
    expect(cellAt(pointy, { x: 0.05, y: 0.05 })).toBeUndefined();
  });
});

describe("hexagon maps", () => {
  it("keeps only cells within the radius of the centre", () => {
    const g: GridGeometry = { kind: "hex", cols: 5, rows: 5, cell: 10, shape: "hexagon" };
    expect(gridCells(g)).toHaveLength(19);
    expect(inGrid(g, { col: 0, row: 0 })).toBe(false);
    expect(inGrid(g, { col: 2, row: 2 })).toBe(true);
  });
});

describe("cell keys", () => {
  it("round-trips and rejects junk", () => {
    expect(parseCellKey(cellKey({ col: 12, row: 3 }))).toEqual({ col: 12, row: 3 });
    expect(parseCellKey("a,1")).toBeUndefined();
  });
});
