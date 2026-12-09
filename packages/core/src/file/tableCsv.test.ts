import { describe, expect, it } from "vitest";
import type { Table } from "../model/data";
import { parseCsv } from "./csv";
import { rowsFromCsv, tableToCsv } from "./tableCsv";

const locales = { locales: ["ru", "en"], defaultLocale: "en" };

const table: Table = {
  id: "t1",
  name: "Spells",
  columns: [
    { id: "name", name: "Name", type: "text", translatable: true },
    { id: "cost", name: "Cost", type: "number", translatable: false },
    { id: "rare", name: "Rare", type: "bool", translatable: false },
  ],
  rows: [
    { id: "r1", cells: { name: { ru: "Огонь", en: "Fire" }, cost: 3, rare: true } },
    { id: "r2", cells: { name: { en: "Ice" }, cost: 0 } },
  ],
  source: { kind: "local" },
  trash: [],
};

describe("table CSV", () => {
  it("writes row ids and one header per language", () => {
    expect(parseCsv(tableToCsv(table, locales))).toEqual([
      ["#id", "Name@ru", "Name@en", "Cost", "Rare"],
      ["r1", "Огонь", "Fire", "3", "true"],
      ["r2", "", "Ice", "0", ""],
    ]);
  });

  it("round-trips rows with typed values", () => {
    const csv = tableToCsv(table, locales);
    expect(rowsFromCsv(csv, table.columns, locales, () => "new")).toEqual(table.rows);
  });

  it("puts a plain value of a translatable column into the default language", () => {
    const t = { ...table, rows: [{ id: "r1", cells: { name: "Fire" } }] };
    expect(parseCsv(tableToCsv(t, locales))[1]).toEqual(["r1", "", "Fire", "", ""]);
  });

  it("gives new ids to rows without one and ignores unknown headers", () => {
    const csv = "#id,Cost,Notes\r\n,5,x\r\n";
    expect(rowsFromCsv(csv, table.columns, locales, () => "new")).toEqual([
      { id: "new", cells: { cost: 5 } },
    ]);
  });

  it("keeps text that is not a valid number", () => {
    const csv = "#id,Cost\r\nr1,X\r\n";
    expect(rowsFromCsv(csv, table.columns, locales, () => "new")[0]!.cells).toEqual({ cost: "X" });
  });
});
