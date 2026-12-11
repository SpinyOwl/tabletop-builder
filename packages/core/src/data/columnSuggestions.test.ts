import { describe, expect, it } from "vitest";
import { createDemoProject } from "../presets/demo";
import { suggestedValues } from "./columnSuggestions";

describe("suggestedValues", () => {
  const project = createDemoProject("Demo", "en");
  const deck = project.decks.find((d) => d.templateColumn !== undefined)!;
  const table = project.tables.find((t) => t.id === deck.table)!;

  it("offers the deck template and its variants for the variant column", () => {
    const names = suggestedValues(project, table, deck.templateColumn!);
    const template = project.components.find((c) => c.id === deck.template)!;
    expect(names[0]).toBe(template.name);
    expect(names.length).toBeGreaterThan(1);
  });

  it("offers terrain names for a map's terrain column, nothing for prose", () => {
    const cells = project.tables.find((t) => t.columns.some((c) => c.name === "Terrain"))!;
    const terrain = cells.columns.find((c) => c.name === "Terrain")!;
    expect(suggestedValues(project, cells, terrain.id)).toEqual(
      project.terrains.map((t) => t.name),
    );
    expect(suggestedValues(project, table, table.columns[0]!.id)).toEqual([]);
  });
});
