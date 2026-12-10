import { describe, expect, it } from "vitest";
import type { Column, Table } from "../model/data";
import { nameColumn, rowName } from "./rowName";

const req = { locale: "ru", fallback: "en" };

function table(columns: Partial<Column>[], cells: Record<string, unknown>): Table {
  return {
    id: "t",
    name: "Cards",
    columns: columns.map((c, i) => ({
      id: `c${i}`,
      name: `col${i}`,
      type: "text",
      translatable: false,
      ...c,
    })),
    rows: [{ id: "r", cells: cells as Table["rows"][number]["cells"] }],
    source: { kind: "local" },
    trash: [],
  };
}

describe("nameColumn", () => {
  it("prefers a column called like Name", () => {
    const t = table([{ name: "Cost", type: "number" }, { name: "Text" }, { name: " Имя " }], {});
    expect(nameColumn(t)?.id).toBe("c2");
  });

  it("falls back to the first text column, then to the first column", () => {
    expect(nameColumn(table([{ type: "number" }, { type: "text" }], {}))?.id).toBe("c1");
    expect(nameColumn(table([{ type: "number" }], {}))?.id).toBe("c0");
    expect(nameColumn(table([], {}))).toBeUndefined();
  });
});

describe("rowName", () => {
  it("reads the name in the requested language", () => {
    const t = table([{ name: "Name", translatable: true }], { c0: { en: "Goblin", ru: "Гоблин" } });
    expect(rowName(t, t.rows[0]!, req)).toBe("Гоблин");
  });

  it("is undefined for an empty name", () => {
    const t = table([{ name: "Name" }], { c0: "  " });
    expect(rowName(t, t.rows[0]!, req)).toBeUndefined();
  });
});
