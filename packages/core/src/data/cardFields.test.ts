import { describe, expect, it } from "vitest";
import { createProject } from "../model/factory";
import { cardField, fieldText, type CardScope } from "./cardFields";

function scope(): CardScope {
  const project = createProject("Spells", "deck");
  project.variables = {
    Name: { type: "text", value: "Game" },
    year: { type: "number", value: 2026 },
  };
  const table = project.tables[0]!;
  return {
    project,
    table,
    row: table.rows[0],
    index: 4,
    copy: 2,
    total: 6,
    date: "2026-12-09",
    req: { locale: "en", fallback: "en" },
  };
}

const text = (s: CardScope, name: string) => fieldText(cardField(s, name));

describe("cardField", () => {
  it("reads system fields", () => {
    const s = scope();
    expect(["$index", "$copy", "$total", "$date", "$locale"].map((n) => text(s, n))).toEqual([
      "4",
      "2",
      "6",
      "2026-12-09",
      "en",
    ]);
    expect(cardField(s, "$nope")).toBeUndefined();
  });

  it("prefers the row column over a project variable of the same name", () => {
    const s = scope();
    expect(text(s, "Name")).toBe("Fireball");
    expect(text(s, "project.Name")).toBe("Game");
    expect(text(s, "row.Name")).toBe("Fireball");
    expect(text(s, "year")).toBe("2026");
    expect(cardField(s, "row.year")).toBeUndefined();
  });

  it("falls back to variables when there is no row", () => {
    const s = { ...scope(), row: undefined };
    expect(text(s, "Name")).toBe("Game");
    expect(text(s, "missing")).toBeUndefined();
  });
});

describe("fieldText", () => {
  it("hides empty values", () => {
    expect(fieldText({ value: null, missing: false })).toBeUndefined();
    expect(fieldText({ value: false, missing: false })).toBe("false");
  });
});
