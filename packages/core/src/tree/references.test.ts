import { describe, expect, it } from "vitest";
import { createComponent, createProject } from "../model/factory";
import { projectDiagnostics } from "../locale/diagnostics";
import { brokenReferences } from "./references";

describe("brokenReferences", () => {
  it("finds nothing in a fresh project", () => {
    expect(brokenReferences(createProject("Spells", "deck"))).toEqual([]);
  });

  it("reports decks, variants and icons that point at deleted resources", () => {
    const project = createProject("Spells", "deck");
    const deck = project.decks[0]!;
    const base = project.components[0]!;
    project.components.push(createComponent("card", { name: "Rare", extends: base.id }));
    project.icons.push({ code: "fire", asset: "a_gone" });
    project.components.shift();
    project.tables = [];
    expect(brokenReferences(project)).toEqual([
      {
        kind: "brokenReference",
        from: { kind: "deck", id: deck.id },
        to: { kind: "component", id: base.id },
      },
      {
        kind: "brokenReference",
        from: { kind: "deck", id: deck.id },
        to: { kind: "table", id: deck.table },
      },
      {
        kind: "brokenReference",
        from: { kind: "component", id: project.components[0]!.id },
        to: { kind: "component", id: base.id },
      },
      {
        kind: "brokenReference",
        from: { kind: "icon", id: "fire" },
        to: { kind: "asset", id: "a_gone" },
      },
    ]);
    expect(projectDiagnostics(project)).toHaveLength(4);
  });
});
