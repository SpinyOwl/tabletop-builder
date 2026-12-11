import { describe, expect, it } from "vitest";
import { expandDeck } from "../data/deck";
import { createProject } from "../model/factory";
import { brokenReferences } from "../tree/references";

describe("HTML samples preset", () => {
  const project = createProject("Samples", "html");
  const req = { locale: "en", fallback: "en" };

  it("adds a spell deck, a hero and a token deck drawn by markups", () => {
    expect(project.components.map((c) => [c.name, c.width, c.height])).toEqual([
      ["Spell card", 63, 88],
      ["Hero", 148, 210],
      ["Token", 25, 25],
    ]);
    expect(project.markups.map((m) => m.name)).toEqual(["Spell card", "Hero", "Token"]);
    expect(project.components[2]!.shape).toEqual({ kind: "ellipse" });
    expect(project.stylesheets.map((s) => s.name)).toEqual(["base"]);
    const sizes = project.decks.map((d) => [d.name, expandDeck(project, d, req).cards.length]);
    expect(sizes).toEqual([
      ["Spells", 6],
      ["Tokens", 8],
    ]);
  });

  it("fills the hero from project variables", () => {
    const hero = project.markups.find((m) => m.name === "Hero")!;
    for (const name of hero.html.matchAll(/\{\{(\w+)\}\}/g)) {
      expect(project.variables).toHaveProperty(name[1]!);
    }
  });

  it("has no broken references", () => {
    expect(brokenReferences(project)).toEqual([]);
  });
});
