import { describe, expect, it } from "vitest";
import type { Table } from "../model/data";
import { applyCsvImport, planCsvImport, tableFromCsv } from "./csvImport";

const l = { locales: ["en", "ru"], defaultLocale: "en" };
const AT = "2026-12-09T00:00:00Z";

function spells(): Table {
  return {
    id: "t",
    name: "Spells",
    columns: [
      { id: "name", name: "Name", type: "text", translatable: true },
      { id: "cost", name: "Cost", type: "number", translatable: false },
    ],
    rows: [
      { id: "r1", cells: { name: { en: "Fire" }, cost: 1 } },
      { id: "r2", cells: { name: { en: "Ice" }, cost: 2 } },
    ],
    source: { kind: "local" },
    trash: [],
  };
}

describe("tableFromCsv", () => {
  it("builds typed columns, merging Name@en and Name@ru", () => {
    const t = tableFromCsv(
      "Spells",
      { name: "spells.csv", kind: "csv" },
      "Name@en,Name@ru,Cost,Rare,Note\nFire,Огонь,3,true,\nIce,,4,false,x",
      l,
      AT,
    );
    expect(t.columns.map((c) => [c.name, c.type, c.translatable])).toEqual([
      ["Name", "text", true],
      ["Cost", "number", false],
      ["Rare", "bool", false],
      ["Note", "text", false],
    ]);
    expect(t.rows).toHaveLength(2);
    expect(t.rows[0]!.cells[t.columns[0]!.id]).toEqual({ en: "Fire", ru: "Огонь" });
    expect(t.source).toEqual({ kind: "csv", fileName: "spells.csv", importedAt: AT });
  });

  it("builds a table from spreadsheet records", () => {
    const records = [
      ["Name", "Cost"],
      ["Fire", "3"],
    ];
    const t = tableFromCsv("Spells", { name: "spells.xlsx", kind: "xlsx" }, records, l, AT);
    expect(t.columns.map((c) => [c.name, c.type])).toEqual([
      ["Name", "text"],
      ["Cost", "number"],
    ]);
    expect(t.source).toEqual({ kind: "xlsx", fileName: "spells.xlsx", importedAt: AT });
  });
});

describe("planCsvImport", () => {
  const csv = "#id,Cost,Element\nr1,1,fire\nr2,5,\n,7,air";

  it("merges by id: updates, adds, keeps rows missing from the file", () => {
    const t = spells();
    const plan = planCsvImport(t, csv, l, "merge");
    expect({ added: plan.added, changed: plan.changed, removed: plan.removed.length }).toEqual({
      added: 1,
      changed: 2,
      removed: 0,
    });
    expect(plan.columns.map((c) => c.name)).toEqual(["Name", "Cost", "Element"]);
    expect(plan.rows.find((r) => r.id === "r2")!.cells).toMatchObject({
      name: { en: "Ice" },
      cost: 5,
    });
  });

  it("replaces: drops rows missing from the file into the trash", () => {
    const t = spells();
    const plan = planCsvImport(t, "#id,Cost\nr2,2", l, "replace");
    expect({ added: plan.added, changed: plan.changed, removed: plan.removed.length }).toEqual({
      added: 0,
      changed: 1,
      removed: 1,
    });
    applyCsvImport(t, plan, { kind: "csv", fileName: "s.csv", importedAt: AT });
    expect(t.rows.map((r) => r.id)).toEqual(["r2"]);
    expect(t.trash.map((r) => r.id)).toEqual(["r1"]);
  });
});
