import { describe, expect, it } from "vitest";
import { createDemoProject } from "../presets/demo";
import { setTranslatable } from "./columnKind";
import { isMapCellsTable, untranslatedTextColumns } from "./languageColumns";

const demo = () => createDemoProject("Demo", "ru");
const tableNamed = (p: ReturnType<typeof demo>, name: string) =>
  p.tables.find((t) => t.name === name)!;

describe("untranslatedTextColumns", () => {
  it("is empty when every prose column is translated", () => {
    const p = demo();
    expect(untranslatedTextColumns(p, tableNamed(p, "Заклинания"))).toEqual([]);
  });

  it("lists a text column that lost its translations, but not the variant column", () => {
    const p = demo();
    const spells = tableNamed(p, "Заклинания");
    const name = spells.columns[0]!;
    setTranslatable(spells, name.id, false, p.defaultLocale);
    expect(untranslatedTextColumns(p, spells).map((c) => c.name)).toEqual(["Название"]);
  });

  it("skips key columns, map cells and one-language projects", () => {
    const p = demo();
    expect(untranslatedTextColumns(p, tableNamed(p, "Переводы"))).toEqual([]);
    const cells = tableNamed(p, "Клетки карты");
    expect(isMapCellsTable(p, cells.id)).toBe(true);
    expect(untranslatedTextColumns(p, cells)).toEqual([]);
    p.locales = ["ru"];
    const spells = tableNamed(p, "Заклинания");
    setTranslatable(spells, spells.columns[0]!.id, false, "ru");
    expect(untranslatedTextColumns(p, spells)).toEqual([]);
  });
});
