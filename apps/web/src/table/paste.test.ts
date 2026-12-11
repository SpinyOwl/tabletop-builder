import { describe, expect, it } from "vitest";
import type { Table } from "@ttb/core";
import { fillDown, parseTsv, pasteBlock } from "./paste";

function table(): Table {
  return {
    id: "t",
    name: "T",
    columns: [
      { id: "name", name: "Name", type: "text", translatable: true },
      { id: "cost", name: "Cost", type: "number", translatable: false },
    ],
    rows: [
      { id: "r1", cells: { name: { en: "A" }, cost: 1 } },
      { id: "r2", cells: { name: { en: "B" }, cost: 2 } },
    ],
    source: { kind: "local" },
    trash: [],
  };
}

const localeOf = (id: string) => (id === "name" ? { locale: "ru" } : undefined);

describe("parseTsv", () => {
  it("splits lines and tabs, ignoring a trailing newline", () => {
    expect(parseTsv("a\tb\r\nc\td\n")).toEqual([
      ["a", "b"],
      ["c", "d"],
    ]);
  });
});

describe("pasteBlock", () => {
  it("writes typed values, adds rows and drops extra columns", () => {
    const t = table();
    pasteBlock(
      t,
      { rowId: "r2", col: 0 },
      [
        ["Б", "5", "x"],
        ["В", "7"],
      ],
      localeOf,
    );
    expect(t.rows[1]!.cells).toEqual({ name: { en: "B", ru: "Б" }, cost: 5 });
    expect(t.rows).toHaveLength(3);
    expect(t.rows[2]!.cells).toEqual({ name: { ru: "В" }, cost: 7 });
  });
});

describe("pasteBlock in a sorted view", () => {
  it("goes down the rows as shown, not as stored", () => {
    const t = table();
    pasteBlock(t, { rowId: "r2", col: 1 }, [["8"], ["9"]], localeOf, ["r2", "r1"]);
    expect([t.rows[0]!.cells.cost, t.rows[1]!.cells.cost]).toEqual([9, 8]);
  });
});

describe("fillDown", () => {
  it("copies one cell into the given rows", () => {
    const t = table();
    fillDown(t, { rowId: "r1", col: 0 }, ["r2"]);
    expect(t.rows[1]!.cells.name).toEqual({ en: "A" });
    expect(t.rows[1]!.cells.name).not.toBe(t.rows[0]!.cells.name);
    fillDown(t, { rowId: "gone", col: 0 }, ["r2"]);
  });
});
