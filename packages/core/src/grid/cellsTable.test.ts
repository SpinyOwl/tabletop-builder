import { describe, expect, it } from "vitest";
import { TableSchema, type Table } from "../model/data";
import { createGroup, createNode, createProject } from "../model/factory";
import type { GridNode, GroupNode } from "../model/node";
import type { Terrain } from "../model/terrain";
import {
  addCellsTable,
  tableCells,
  withGridTables,
  withTableCells,
  writeTableCell,
} from "./cellsTable";

const TERRAINS: Terrain[] = [
  { id: "forest", name: "Forest", fill: "#86b06f" },
  { id: "water", name: "Water", fill: "#8dbbd8" },
];

const grid = (init: Partial<GridNode> = {}): GridNode =>
  createNode({ type: "grid", kind: "square", cols: 4, rows: 3, cell: 10, ...init });

function table(rows: string[][], header = ["cell", "TERRAIN", "Label"]): Table {
  const columns = header.map((name, i) => ({ id: `c${i}`, name }));
  return TableSchema.parse({
    id: "map",
    name: "Map",
    columns,
    rows: rows.map((cells, r) => ({
      id: `r${r}`,
      cells: Object.fromEntries(cells.map((v, i) => [`c${i}`, v])),
    })),
  });
}

describe("tableCells", () => {
  it("reads cells written as 0101 or A1, and terrains by name in any case", () => {
    const cells = tableCells(
      grid(),
      table([
        ["0102", "forest", "Castle"],
        ["c1", "Water", ""],
        [" d3 ", "", "Ruins"],
      ]),
      TERRAINS,
    );
    expect(cells).toEqual({
      "0,1": { terrain: "forest", label: "Castle" },
      "2,0": { terrain: "water" },
      "3,2": { label: "Ruins" },
    });
  });

  it("reads axial q,r on hex maps", () => {
    const hex = grid({ kind: "hex" });
    const [ref] = Object.keys(tableCells(hex, table([["1, 1", "Water"]]), TERRAINS));
    expect(ref).toBeDefined();
  });

  it("skips rows naming no cell of the grid and unknown terrains", () => {
    const cells = tableCells(
      grid(),
      table([
        ["Z9", "Forest", "x"],
        ["0101", "Lava", ""],
      ]),
      TERRAINS,
    );
    expect(cells).toEqual({ "0,0": {} });
  });

  it("reads nothing without a Cell column", () => {
    expect(tableCells(grid(), table([["0101"]], ["Where"]), TERRAINS)).toEqual({});
  });
});

describe("withTableCells", () => {
  const linked = grid({
    cellsTable: "map",
    cells: { "0,0": { terrain: "water", off: true }, "1,1": { terrain: "water", label: "Old" } },
  });

  it("takes terrains and names from the table, and only cut-out cells from the node", () => {
    const shown = withTableCells(linked, table([["0202", "Forest", ""]]), TERRAINS);
    expect(shown.cells).toEqual({ "0,0": { off: true }, "1,1": { terrain: "forest" } });
  });

  it("keeps the node's own cells when the table is not the linked one", () => {
    expect(withTableCells(linked, undefined, TERRAINS)).toBe(linked);
    expect(withTableCells(grid(), table([]), TERRAINS).cells).toEqual({});
  });
});

describe("writeTableCell", () => {
  it("adds a row in the grid's label format, then edits that row", () => {
    const g = grid({ labels: "a1" });
    const t = table([], []);
    writeTableCell(t, g, { col: 1, row: 2 }, { terrain: TERRAINS[0]! });
    writeTableCell(t, g, { col: 1, row: 2 }, { label: "Camp" });
    expect(t.columns.map((c) => c.name)).toEqual(["Cell", "Terrain", "Label"]);
    expect(t.rows.map((r) => Object.values(r.cells))).toEqual([["B3", "Forest", "Camp"]]);
    writeTableCell(t, g, { col: 1, row: 2 }, { terrain: null });
    expect(tableCells(g, t, TERRAINS)).toEqual({ "1,2": { label: "Camp" } });
  });

  it("finds a row written in another format", () => {
    const t = table([["0203", "Water", ""]]);
    writeTableCell(t, grid(), { col: 1, row: 2 }, { label: "Camp" });
    expect(t.rows).toHaveLength(1);
    expect(t.rows[0]!.cells).toEqual({ c0: "0203", c1: "Water", c2: "Camp" });
  });
});

describe("addCellsTable", () => {
  it("moves the painted map into a new linked table", () => {
    const project = { ...createProject("P"), terrains: TERRAINS };
    const g = grid({
      cells: { "2,1": { terrain: "forest", label: "Wood" }, "0,0": { off: true } },
    });
    const t = addCellsTable(project, g, "Map cells");
    expect(project.tables).toContain(t);
    g.cellsTable = t.id;
    expect(t.rows.map((r) => Object.values(r.cells))).toEqual([["0302", "Forest", "Wood"]]);
    expect(withTableCells(g, t, TERRAINS).cells).toEqual({
      "0,0": { off: true },
      "2,1": { terrain: "forest", label: "Wood" },
    });
  });
});

describe("withGridTables", () => {
  it("fills linked grids inside groups and leaves unlinked trees as they are", () => {
    const g = grid({ cellsTable: "map" });
    const root = createGroup([createGroup([g])]);
    const project = { tables: [table([["0101", "Water", ""]])], terrains: TERRAINS };
    const shown = withGridTables(root, project);
    expect(((shown.children[0] as GroupNode).children[0] as GridNode).cells).toEqual({
      "0,0": { terrain: "water" },
    });
    const plain = createGroup([grid()]);
    expect(withGridTables(plain, project)).toBe(plain);
  });
});
