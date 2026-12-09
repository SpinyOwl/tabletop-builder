import { describe, expect, it } from "vitest";
import { createProject } from "../model/factory";
import { PrintProfileSchema } from "../model/print";
import type { Table } from "../model/data";
import {
  cellValue,
  columnLocale,
  exportLocales,
  resolveLocalized,
  translate,
  untranslatedCells,
} from "./localize";

const ru = { locale: "ru", fallback: "en" };
const en = { locale: "en", fallback: "en" };

const cards: Table = {
  id: "cards",
  name: "Cards",
  columns: [
    { id: "c1", name: "Name@en", type: "text" },
    { id: "c2", name: "Name@ru", type: "text" },
    { id: "c3", name: "Cost", type: "number" },
  ],
  rows: [
    { id: "r1", cells: { c1: "Fireball", c2: "Огненный шар", c3: 3 } },
    { id: "r2", cells: { c1: "Shield", c2: "", c3: 1 } },
  ],
  source: { kind: "local" },
  trash: [],
};

const strings: Table = {
  id: "tr",
  name: "Translations",
  key: "k",
  columns: [
    { id: "k", name: "key", type: "text" },
    { id: "e", name: "en", type: "text" },
    { id: "r", name: "ru", type: "text" },
  ],
  rows: [
    { id: "t1", cells: { k: "ui.attack", e: "Attack", r: "Атака" } },
    { id: "t2", cells: { k: "ui.defend", e: "Defend", r: null } },
  ],
  source: { kind: "local" },
  trash: [],
};

function project() {
  const p = createProject("L10n", { width: 63, height: 88 });
  p.locales = ["en", "ru"];
  p.tables = [cards, strings];
  p.translationTable = "tr";
  return p;
}

describe("columnLocale", () => {
  it("splits base name and language", () => {
    expect(columnLocale("Name@ru")).toEqual({ base: "Name", locale: "ru" });
    expect(columnLocale("Cost")).toEqual({ base: "Cost" });
    expect(columnLocale("@ru")).toEqual({ base: "@ru" });
  });
});

describe("resolveLocalized", () => {
  it("passes plain values through", () => {
    expect(resolveLocalized("x", ru)).toEqual({ value: "x", missing: false });
  });
  it("falls back to the default language and flags it", () => {
    expect(resolveLocalized({ en: "Ashes" }, ru)).toEqual({ value: "Ashes", missing: true });
    expect(resolveLocalized({ en: "Ashes", ru: "Пепел" }, ru).value).toBe("Пепел");
  });
});

describe("cellValue", () => {
  it("reads the column of the requested language", () => {
    expect(cellValue(cards, cards.rows[0]!, "Name", ru).value).toBe("Огненный шар");
    expect(cellValue(cards, cards.rows[0]!, "Name", en).value).toBe("Fireball");
  });
  it("falls back on empty cells", () => {
    expect(cellValue(cards, cards.rows[1]!, "Name", ru)).toEqual({
      value: "Shield",
      missing: true,
    });
  });
  it("reads plain columns in every language", () => {
    expect(cellValue(cards, cards.rows[0]!, "Cost", ru)).toEqual({ value: 3, missing: false });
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

describe("untranslatedCells", () => {
  it("lists empty translations in data and translation tables", () => {
    expect(untranslatedCells(project())).toEqual([
      { table: "cards", row: "r2", column: "Name", locale: "ru" },
      { table: "tr", row: "t2", column: "ui.defend", locale: "ru" },
    ]);
  });
});
