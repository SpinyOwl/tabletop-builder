import { describe, expect, it } from "vitest";
import type { Table } from "../model/data";
import {
  addColumn,
  addRow,
  deleteColumn,
  deleteRows,
  emptyTrash,
  moveColumn,
  moveRow,
  renameColumn,
  restoreRows,
  setCell,
} from "./tableEdits";

function spells(): Table {
  return {
    id: "t1",
    name: "Spells",
    columns: [
      { id: "name", name: "Name", type: "text", translatable: true },
      { id: "cost", name: "Cost", type: "number", translatable: false },
    ],
    rows: [
      { id: "r1", cells: { name: { en: "Fire" }, cost: 1 } },
      { id: "r2", cells: { name: { en: "Ice" }, cost: 2 } },
      { id: "r3", cells: { name: { en: "Wind" }, cost: 3 } },
    ],
    key: "name",
    source: { kind: "local" },
    trash: [],
  };
}

const ids = (rows: { id: string }[]) => rows.map((r) => r.id);

describe("table edits", () => {
  it("adds rows at the end or at a position", () => {
    const table = spells();
    const last = addRow(table);
    const first = addRow(table, { cost: 0 }, 0);
    expect(ids(table.rows)).toEqual([first.id, "r1", "r2", "r3", last.id]);
    expect(first.cells).toEqual({ cost: 0 });
  });

  it("adds columns with a free name, at the end or at a given place", () => {
    const table = spells();
    expect(addColumn(table, "Type").name).toBe("Type");
    expect(addColumn(table, "Cost", "number").name).toBe("Cost 2");
    expect(addColumn(table, "First", "text", 0)).toBe(table.columns[0]);
    expect(table.columns).toHaveLength(5);
  });

  it("sets plain and per-language cells", () => {
    const table = spells();
    setCell(table, "r1", "cost", 5);
    setCell(table, "r1", "name", "Огонь", { locale: "ru" });
    expect(table.rows[0]!.cells).toEqual({ name: { en: "Fire", ru: "Огонь" }, cost: 5 });
    setCell(table, "missing", "cost", 9);
    table.rows[1]!.cells.name = "Ice";
    setCell(table, "r2", "name", "Лёд", { locale: "ru", plainLocale: "en" });
    expect(table.rows[1]!.cells.name).toEqual({ en: "Ice", ru: "Лёд" });
  });

  it("renames and moves columns and rows", () => {
    const table = spells();
    renameColumn(table, "cost", "Mana");
    moveColumn(table, "cost", 0);
    moveRow(table, "r3", 0);
    moveRow(table, "r1", 99);
    expect(table.columns.map((c) => c.name)).toEqual(["Mana", "Name"]);
    expect(ids(table.rows)).toEqual(["r3", "r2", "r1"]);
  });

  it("deletes a column with its cells and key", () => {
    const table = spells();
    deleteRows(table, ["r1"]);
    deleteColumn(table, "name");
    expect(table.key).toBeUndefined();
    expect(table.rows[0]!.cells).toEqual({ cost: 2 });
    expect(table.trash[0]!.cells).toEqual({ cost: 1 });
  });

  it("moves rows to the trash and back", () => {
    const table = spells();
    deleteRows(table, ["r1", "r3"]);
    expect(ids(table.rows)).toEqual(["r2"]);
    expect(ids(table.trash)).toEqual(["r1", "r3"]);
    restoreRows(table, ["r3"]);
    expect(ids(table.rows)).toEqual(["r2", "r3"]);
    emptyTrash(table);
    expect(table.trash).toEqual([]);
  });
});
