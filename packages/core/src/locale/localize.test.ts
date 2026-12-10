import { describe, expect, it } from "vitest";
import { createProject } from "../model/factory";
import { PrintProfileSchema } from "../model/print";
import { TableSchema, type Table } from "../model/data";
import { cellValue, exportLocales, resolveLocalized, translate } from "./localize";
import { projectDiagnostics } from "./diagnostics";

const ru = { locale: "ru", fallback: "en" };
const en = { locale: "en", fallback: "en" };

const cards: Table = TableSchema.parse({
  id: "cards",
  name: "Cards",
  columns: [
    { id: "name", name: "Name", translatable: true },
    { id: "cost", name: "Cost", type: "number" },
  ],
  rows: [
    { id: "r1", cells: { name: { en: "Fireball", ru: "Огненный шар" }, cost: 3 } },
    { id: "r2", cells: { name: { en: "Shield", ru: "" }, cost: 1 } },
  ],
});

const strings: Table = TableSchema.parse({
  id: "tr",
  name: "Translations",
  key: "k",
  columns: [
    { id: "k", name: "key" },
    { id: "text", name: "text", translatable: true },
  ],
  rows: [
    { id: "t1", cells: { k: "ui.attack", text: { en: "Attack", ru: "Атака" } } },
    { id: "t2", cells: { k: "ui.defend", text: { en: "Defend" } } },
  ],
});

function project() {
  const p = createProject("L10n");
  p.locales = ["en", "ru"];
  p.tables = [cards, strings];
  p.translationTable = "tr";
  return p;
}

describe("resolveLocalized", () => {
  it("passes plain values through", () => {
    expect(resolveLocalized("x", ru)).toEqual({ value: "x", missing: false });
    expect(resolveLocalized(undefined, ru)).toEqual({ value: null, missing: false });
  });
  it("falls back to the default language and flags it", () => {
    expect(resolveLocalized({ en: "Ashes" }, ru)).toEqual({ value: "Ashes", missing: true });
    expect(resolveLocalized({ en: "Ashes", ru: "Пепел" }, ru).value).toBe("Пепел");
    expect(resolveLocalized({ ru: "Пепел" }, en)).toEqual({ value: null, missing: false });
  });
});

describe("cellValue", () => {
  const [name, cost] = cards.columns as [Table["columns"][0], Table["columns"][0]];
  it("reads the requested language", () => {
    expect(cellValue(cards.rows[0]!, name, ru).value).toBe("Огненный шар");
    expect(cellValue(cards.rows[0]!, name, en).value).toBe("Fireball");
  });
  it("falls back on empty cells", () => {
    expect(cellValue(cards.rows[1]!, name, ru)).toEqual({ value: "Shield", missing: true });
  });
  it("reads plain columns in every language", () => {
    expect(cellValue(cards.rows[0]!, cost, ru)).toEqual({ value: 3, missing: false });
  });
});

describe("translate", () => {
  it("looks keys up in the translation table", () => {
    expect(translate(project(), "ui.attack", ru).value).toBe("Атака");
    expect(translate(project(), "ui.defend", ru)).toEqual({ value: "Defend", missing: true });
  });
  it("returns the key itself when unknown", () => {
    expect(translate(project(), "ui.none", ru)).toEqual({ value: "ui.none", missing: true });
  });
});

describe("exportLocales", () => {
  it("expands default, all and lists", () => {
    const p = project();
    const profile = (locales: unknown) => PrintProfileSchema.parse({ id: "p", name: "P", locales });
    expect(exportLocales(profile(undefined), p)).toEqual(["en"]);
    expect(exportLocales(profile("all"), p)).toEqual(["en", "ru"]);
    expect(exportLocales(profile(["ru", "de"]), p)).toEqual(["ru"]);
  });
});

describe("projectDiagnostics", () => {
  it("lists untranslated cells and variable name clashes", () => {
    const p = project();
    p.variables = { Cost: { type: "number", value: 0 } };
    expect(projectDiagnostics(p)).toEqual([
      { kind: "untranslated", table: "cards", row: "r2", column: "name", locale: "ru" },
      { kind: "untranslated", table: "tr", row: "t2", column: "text", locale: "ru" },
      { kind: "nameClash", name: "Cost", table: "cards" },
    ]);
  });

  it("lists deck rows with bad counts or variants and broken filters", () => {
    const p = createProject("Spells", "deck");
    const deck = p.decks[0]!;
    const table = p.tables.find((t) => t.id === deck.table)!;
    const [count, row] = [deck.countColumn!, table.rows[0]!];
    row.cells[count] = "many";
    deck.templateColumn = table.columns[0]!.id;
    deck.filter = { kind: "expr", expr: "Cost >" };
    expect(projectDiagnostics(p)).toEqual([
      { kind: "badFilter", deck: deck.id, message: expect.any(String) },
      { kind: "badCount", deck: deck.id, row: row.id },
      ...table.rows.map((r) => ({
        kind: "unknownVariant",
        deck: deck.id,
        row: r.id,
        value: r.cells[table.columns[0]!.id],
      })),
    ]);
  });
});
