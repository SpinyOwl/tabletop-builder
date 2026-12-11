import { describe, expect, it } from "vitest";
import { createComponent, createProject } from "../model/factory";
import {
  deleteResource,
  duplicateResource,
  findUsages,
  referenceText,
  renameResource,
} from "./resourceActions";

function deckProject() {
  const project = createProject("Spells", "deck");
  const deck = project.decks[0]!;
  return { project, deck, template: deck.template, table: deck.table };
}

describe("resource actions", () => {
  it("renames named resources and keyed ones, keeping variable order", () => {
    const { project, template } = deckProject();
    project.variables = { a: { type: "text", value: 1 }, b: { type: "text", value: 2 } };
    project.icons.push({ code: "fire", asset: "a1" });
    project.keywords.push({ name: "Haste", names: {}, style: { bold: true } });
    renameResource(project, { kind: "component", id: template }, "Front");
    renameResource(project, { kind: "variable", id: "a" }, "z");
    renameResource(project, { kind: "icon", id: "fire" }, "flame");
    renameResource(project, { kind: "keyword", id: "Haste" }, "Swift");
    expect(project.components.find((c) => c.id === template)?.name).toBe("Front");
    expect(Object.keys(project.variables)).toEqual(["z", "b"]);
    expect(project.icons[0]?.code).toBe("flame");
    expect(project.keywords[0]?.name).toBe("Swift");
  });

  it("duplicates a resource right after the original with a fresh id", () => {
    const { project, template } = deckProject();
    const name = project.components[0]!.name;
    const copy = duplicateResource(project, { kind: "component", id: template });
    expect(copy?.id).not.toBe(template);
    expect(project.components[1]?.id).toBe(copy?.id);
    expect(project.components[1]?.name).not.toBe(name);
    expect(duplicateResource(project, { kind: "variable", id: "x" })).toBeUndefined();
  });

  it("deletes resources of every kind", () => {
    const { project, table } = deckProject();
    project.variables.year = { type: "number", value: 2026 };
    project.icons.push({ code: "fire", asset: "a1" });
    deleteResource(project, { kind: "table", id: table });
    deleteResource(project, { kind: "variable", id: "year" });
    deleteResource(project, { kind: "icon", id: "fire" });
    expect(project.tables).toEqual([]);
    expect(project.variables).toEqual({});
    expect(project.icons).toEqual([]);
  });

  it("finds decks, variants and icons that point at a resource", () => {
    const { project, deck, template, table } = deckProject();
    const variant = createComponent("card", { name: "Rare", extends: template });
    project.components.push(variant);
    project.icons.push({ code: "fire", asset: "a1" });
    expect(findUsages(project, { kind: "component", id: template })).toEqual([
      { kind: "deck", id: deck.id },
      { kind: "component", id: variant.id },
    ]);
    expect(findUsages(project, { kind: "table", id: table })).toEqual([
      { kind: "deck", id: deck.id },
    ]);
    expect(findUsages(project, { kind: "asset", id: "a1" })).toEqual([
      { kind: "icon", id: "fire" },
    ]);
    expect(findUsages(project, { kind: "keyword", id: "Haste" })).toEqual([]);
  });

  it("writes references the way text uses them", () => {
    expect(referenceText({ kind: "variable", id: "year" })).toBe("{{year}}");
    expect(referenceText({ kind: "icon", id: "fire" })).toBe(":fire:");
    expect(referenceText({ kind: "keyword", id: "Haste" })).toBe("{{keyword:Haste}}");
    expect(referenceText({ kind: "deck", id: "d1" })).toBe("d1");
  });
});
