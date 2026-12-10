import { describe, expect, it } from "vitest";
import { createProject, TableSchema, type CardScope } from "@ttb/core";
import { cardFileStem } from "./fileNames";

const table = TableSchema.parse({
  id: "t",
  name: "Spells",
  columns: [{ id: "n", name: "Name" }],
  rows: [{ id: "r1", cells: { n: "Fire: ball?" } }],
});

const scope: CardScope = {
  project: createProject("p"),
  table,
  row: table.rows[0],
  index: 7,
  copy: 1,
  total: 30,
  date: "2026-12-10",
  req: { locale: "ru", fallback: "en" },
};

describe("cardFileStem", () => {
  it("fills columns and system fields, padding numbers", () => {
    expect(cardFileStem("{{Name}}_{{$locale}}_{{$index:03}}", scope)).toBe("Fire_ ball__ru_007");
  });

  it("drops unknown fields and falls back to the card number", () => {
    expect(cardFileStem("{{missing}}", scope)).toBe("card_7");
  });
});
