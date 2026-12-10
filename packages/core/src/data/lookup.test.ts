import { describe, expect, it } from "vitest";
import { createProject } from "../model/factory";
import type { Table } from "../model/data";
import { findTable, lookupValue } from "./lookup";

const factions = (): Table => ({
  id: "t_f",
  name: "Factions",
  key: "k",
  columns: [
    { id: "k", name: "Key", type: "text", translatable: false },
    { id: "frame", name: "Frame", type: "color", translatable: false },
    { id: "title", name: "Title", type: "text", translatable: true },
  ],
  rows: [
    { id: "r1", cells: { k: "fire", frame: "#c33", title: { en: "Fire", ru: "Огонь" } } },
    { id: "r2", cells: { k: 2, frame: "#33c", title: { en: "Two" } } },
  ],
  source: { kind: "local" },
  trash: [],
});

function project() {
  const p = createProject("Spells");
  p.tables.push(factions());
  return p;
}

const ru = { locale: "ru", fallback: "en" };

describe("lookup", () => {
  it("finds tables by id or name", () => {
    expect(findTable(project(), "t_f")?.name).toBe("Factions");
    expect(findTable(project(), "Factions")?.id).toBe("t_f");
  });

  it("picks the row by key and reads a column by name or id", () => {
    const p = project();
    expect(lookupValue(p, { table: "Factions", column: "Frame" }, "fire", ru)?.value).toBe("#c33");
    expect(lookupValue(p, { table: "t_f", column: "title" }, "fire", ru)?.value).toBe("Огонь");
    expect(lookupValue(p, { table: "t_f", column: "Title" }, "2", ru)).toEqual({
      value: "Two",
      missing: true,
    });
  });

  it("gives undefined for a missing table, column, key column or row", () => {
    const p = project();
    expect(lookupValue(p, { table: "Nope", column: "Frame" }, "fire", ru)).toBeUndefined();
    expect(lookupValue(p, { table: "t_f", column: "Nope" }, "fire", ru)).toBeUndefined();
    expect(lookupValue(p, { table: "t_f", column: "Frame" }, "water", ru)).toBeUndefined();
    delete p.tables[0]!.key;
    expect(lookupValue(p, { table: "t_f", column: "Frame" }, "fire", ru)).toBeUndefined();
  });
});
