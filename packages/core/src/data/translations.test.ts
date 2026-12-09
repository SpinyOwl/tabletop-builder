import { describe, expect, it } from "vitest";
import { createProject } from "../model/factory";
import type { Table } from "../model/data";
import { translate } from "../locale/localize";
import { parseCsv } from "../file/csv";
import { applyTranslationCsv, ensureTranslationTable, translationCsv } from "./translations";

function spells(): Table {
  return {
    id: "t",
    name: "Spells",
    columns: [
      { id: "name", name: "Name", type: "text", translatable: true },
      { id: "cost", name: "Cost", type: "number", translatable: false },
      { id: "text", name: "Text", type: "text", translatable: true },
    ],
    rows: [
      { id: "r1", cells: { name: { en: "Fire", ru: "Огонь" }, cost: 1, text: "Burn" } },
      { id: "r2", cells: { name: { en: "Ice" }, cost: 2 } },
    ],
    source: { kind: "local" },
    trash: [],
  };
}

describe("ensureTranslationTable", () => {
  it("creates the {{t:key}} table once", () => {
    const p = createProject("Spells");
    const table = ensureTranslationTable(p, "Переводы");
    expect(ensureTranslationTable(p, "Other")).toBe(table);
    expect(p.translationTable).toBe(table.id);
    table.rows.push({
      id: "r",
      cells: { [table.key!]: "ui.go", [table.columns[1]!.id]: { en: "Go" } },
    });
    expect(translate(p, "ui.go", { locale: "en", fallback: "en" }).value).toBe("Go");
  });
});

describe("translation CSV", () => {
  it("lists source and target text of translatable columns", () => {
    expect(parseCsv(translationCsv(spells(), "en", "ru"))).toEqual([
      ["#id", "Name@en", "Name@ru", "Text@en", "Text@ru"],
      ["r1", "Fire", "Огонь", "Burn", ""],
      ["r2", "Ice", "", "", ""],
    ]);
  });

  it("writes only filled target cells of known rows", () => {
    const table = spells();
    const csv = "#id,Name@en,Name@ru,Text@ru\nr1,CHANGED,,Жжёт\nr2,,Лёд,\nr9,,X,";
    expect(applyTranslationCsv(table, csv, "ru", "en")).toEqual({ written: 2, unknownRows: 1 });
    expect(table.rows[0]!.cells).toMatchObject({
      name: { en: "Fire", ru: "Огонь" },
      text: { ru: "Жжёт" },
    });
    expect(table.rows[1]!.cells.name).toEqual({ en: "Ice", ru: "Лёд" });
  });
});
