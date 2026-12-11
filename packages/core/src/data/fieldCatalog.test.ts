import { describe, expect, it } from "vitest";
import { createProject } from "../model/factory";
import { addHtmlCard } from "../presets/htmlCard";
import { fieldCatalog } from "./fieldCatalog";

function project() {
  const p = createProject("Spells");
  const column = (id: string, name: string) => ({
    id,
    name,
    type: "text" as const,
    translatable: false,
  });
  p.tables.push({
    id: "t1",
    name: "Spells",
    columns: [column("n", "Name"), column("c", "Cost")],
    rows: [],
    source: { kind: "local" },
    trash: [],
  });
  p.variables = { game: { type: "text", value: "Ashes" } };
  p.keywords.push({ name: "Haste", names: { ru: "Спешка" }, style: { bold: true } });
  p.icons.push({ code: "fire", asset: "a1" });
  addHtmlCard(p, "Spell");
  addHtmlCard(p, "Spell 2");
  return p;
}

describe("fieldCatalog", () => {
  const names = (kind: string) =>
    fieldCatalog(project())
      .filter((e) => e.kind === kind)
      .map((e) => e.name);

  it("lists columns with their table", () => {
    expect(fieldCatalog(project())).toContainEqual({
      kind: "column",
      name: "Name",
      detail: "Spells",
    });
    expect(names("column")).toEqual(["Name", "Cost"]);
  });

  it("lists variables, system fields, keywords and icons", () => {
    expect(names("variable")).toEqual(["game"]);
    expect(names("system")).toContain("$index");
    expect(names("keyword")).toEqual(["Haste", "Спешка"]);
    expect(names("icon")).toEqual(["fire"]);
  });

  it("lists css vars of html blocks once", () => {
    expect(names("cssVar")).toEqual(["--bleed", "--safe"]);
  });
});
