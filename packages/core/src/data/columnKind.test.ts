import { describe, expect, it } from "vitest";
import type { Table } from "../model/data";
import {
  convertScalar,
  isOffChoice,
  setChoiceOptions,
  setColumnType,
  setTranslatable,
  textsLostWhenPlain,
} from "./columnKind";

function table(): Table {
  return {
    id: "t1",
    name: "T",
    columns: [{ id: "c", name: "C", type: "text", translatable: false }],
    rows: [
      { id: "r1", cells: { c: "3,5" } },
      { id: "r2", cells: { c: "abc" } },
      { id: "r3", cells: {} },
    ],
    source: { kind: "local" },
    trash: [{ id: "r4", cells: { c: "7" } }],
  };
}

describe("convertScalar", () => {
  it("reads numbers, booleans and text", () => {
    expect(convertScalar("3,5", "number")).toBe(3.5);
    expect(convertScalar("abc", "number")).toBeNull();
    expect(convertScalar("", "number")).toBe("");
    expect(convertScalar("Да", "bool")).toBe(true);
    expect(convertScalar("no", "bool")).toBe(false);
    expect(convertScalar(12, "text")).toBe("12");
    expect(convertScalar(true, "image")).toBe("true");
  });
});

describe("setColumnType", () => {
  it("converts live and trashed cells", () => {
    const t = table();
    setColumnType(t, "c", "number");
    expect(t.columns[0]!.type).toBe("number");
    expect(t.rows.map((r) => r.cells.c)).toEqual([3.5, null, undefined]);
    expect(t.trash[0]!.cells.c).toBe(7);
  });

  it("converts every language of a translatable cell", () => {
    const t = table();
    t.rows[0]!.cells.c = { en: "1", ru: "2" };
    setColumnType(t, "c", "number");
    expect(t.rows[0]!.cells.c).toEqual({ en: 1, ru: 2 });
  });
});

describe("choice columns", () => {
  it("take the values the cells already hold as their list", () => {
    const t = table();
    t.rows[2]!.cells.c = "abc";
    setColumnType(t, "c", "choice");
    expect(t.columns[0]!.options).toEqual(["3,5", "abc"]);
  });

  it("keep a cleaned list and mark values that aren't on it", () => {
    const t = table();
    setChoiceOptions(t, "c", [" Forest ", "", "Hill", "Forest"]);
    const column = { ...t.columns[0]!, type: "choice" as const };
    expect(column.options).toEqual(["Forest", "Hill"]);
    expect(isOffChoice(column, "Hill")).toBe(false);
    expect(isOffChoice(column, "Lake")).toBe(true);
    expect(isOffChoice(column, "")).toBe(false);
    expect(isOffChoice(t.columns[0]!, "Lake")).toBe(false);
  });
});

describe("setTranslatable", () => {
  it("wraps plain values in the default language", () => {
    const t = table();
    setTranslatable(t, "c", true, "en");
    expect(t.columns[0]!.translatable).toBe(true);
    expect(t.rows[0]!.cells.c).toEqual({ en: "3,5" });
    expect("c" in t.rows[2]!.cells).toBe(false);
  });

  it("keeps the default language, else the first filled one", () => {
    const t = table();
    setTranslatable(t, "c", true, "en");
    t.rows[0]!.cells.c = { en: "Fire", ru: "Огонь" };
    t.rows[1]!.cells.c = { en: "", ru: "Лёд" };
    setTranslatable(t, "c", false, "en");
    expect(t.rows.map((r) => r.cells.c)).toEqual(["Fire", "Лёд", undefined]);
  });
});

describe("textsLostWhenPlain", () => {
  it("counts the other-language texts that turning translation off drops", () => {
    const table: Table = {
      id: "t",
      name: "T",
      columns: [{ id: "c", name: "Name", type: "text", translatable: true }],
      rows: [
        { id: "a", cells: { c: { ru: "Огонь", en: "Fire" } } },
        { id: "b", cells: { c: { ru: "Лёд" } } },
        { id: "c", cells: { c: { en: "Heal" } } },
      ],
      source: { kind: "local" },
      trash: [{ id: "d", cells: { c: { ru: "Тень", en: "Shade", de: "" } } }],
    };
    expect(textsLostWhenPlain(table, "c", "ru")).toBe(2);
  });
});
