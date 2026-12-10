import { describe, expect, it } from "vitest";
import { createProject } from "../model/factory";
import type { Project } from "../model/project";
import { expandDeck } from "./deck";

const req = { locale: "en", fallback: "en" };

/** Starter deck: Fireball ×2, Heal ×3, Ice wall ×1 (Count column). */
function setup() {
  const project = createProject("Spells", "deck");
  const deck = project.decks[0]!;
  delete deck.countColumn;
  const table = project.tables[0]!;
  const col = (name: string) => table.columns.find((c) => c.name === name)!.id;
  const firstText = (p: Project) => p.components[0]!.face.children[0]!.id;
  return { project, deck, table, col, firstText };
}

const names = (cards: { row: { cells: Record<string, unknown> } }[], nameId: string) =>
  cards.map((c) => c.row.cells[nameId]);

describe("expandDeck", () => {
  it("lists one card per row without a count column", () => {
    const { project, deck } = setup();
    const { cards, problems } = expandDeck(project, deck, req);
    expect(cards.map((c) => [c.index, c.copy])).toEqual([
      [1, 1],
      [2, 1],
      [3, 1],
    ]);
    expect(problems).toEqual([]);
  });

  it("repeats rows by their count and reports bad counts", () => {
    const { project, deck, table, col } = setup();
    deck.countColumn = col("Count");
    table.rows[2]!.cells[col("Count")] = "lots";
    const { cards, problems } = expandDeck(project, deck, req);
    expect(names(cards, col("Name"))).toEqual([
      "Fireball",
      "Fireball",
      "Heal",
      "Heal",
      "Heal",
      "Ice wall",
    ]);
    expect(cards.at(-2)).toMatchObject({ index: 5, copy: 3 });
    expect(problems).toEqual([{ kind: "badCount", deck: deck.id, row: table.rows[2]!.id }]);
  });

  it("filters rows with the condition builder or an expression", () => {
    const { project, deck, col } = setup();
    deck.filter = {
      kind: "when",
      combine: "and",
      conditions: [{ field: "Cost", op: "gte", value: 3 }],
    };
    expect(names(expandDeck(project, deck, req).cards, col("Name"))).toEqual([
      "Fireball",
      "Ice wall",
    ]);
    deck.filter = { kind: "expr", expr: 'contains(Name, "heal")' };
    expect(names(expandDeck(project, deck, req).cards, col("Name"))).toEqual(["Heal"]);
  });

  it("keeps every row and reports a broken expression", () => {
    const { project, deck } = setup();
    deck.filter = { kind: "expr", expr: "Cost >" };
    const { cards, problems } = expandDeck(project, deck, req);
    expect(cards).toHaveLength(3);
    expect(problems[0]).toMatchObject({ kind: "badFilter", deck: deck.id });
  });

  it("draws rows with their variant and the card's own edits", () => {
    const { project, deck, table, firstText } = setup();
    const template = project.components[0]!;
    const nodeId = firstText(project);
    project.components.push({
      ...template,
      id: "c_gold",
      name: "Gold",
      extends: template.id,
      patches: { [nodeId]: { name: "Gold background" } },
    });
    table.columns.push({
      id: "v",
      name: "Variant",
      type: "text",
      translatable: false,
    });
    deck.templateColumn = "v";
    table.rows[0]!.cells.v = "Gold";
    table.rows[1]!.cells.v = "Nope";
    deck.overrides = { [table.rows[2]!.id]: { [nodeId]: { visible: false } } };
    const { cards, problems } = expandDeck(project, deck, req);
    const first = (i: number) => cards[i]!.component.face.children[0]!;
    expect(first(0).name).toBe("Gold background");
    expect(first(1).name).toBe(template.face.children[0]!.name);
    expect(first(2).visible).toBe(false);
    expect(template.face.children[0]!.visible).toBe(true);
    expect(problems).toEqual([
      { kind: "unknownVariant", deck: deck.id, row: table.rows[1]!.id, value: "Nope" },
    ]);
  });

  it("reports a missing template or table", () => {
    const { project, deck } = setup();
    project.tables = [];
    expect(expandDeck(project, deck, req).problems).toEqual([{ kind: "noTable", deck: deck.id }]);
    project.components = [];
    expect(expandDeck(project, deck, req).problems.map((p) => p.kind)).toEqual([
      "noTemplate",
      "noTable",
    ]);
  });
});
