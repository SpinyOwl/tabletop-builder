import { describe, expect, it } from "vitest";
import { addColumn } from "../data/tableEdits";
import { addStarterDeck, createProject } from "../model/factory";
import { expandDeck } from "../data/deck";
import { addTokenSet, isTokenSet } from "./tokenSet";

function project() {
  const p = createProject("Tokens", "blank");
  const starter = addStarterDeck(p, "Monsters");
  return { p, table: p.tables.find((t) => t.id === starter.table)!, starter };
}

describe("addTokenSet", () => {
  it("adds a round token template and a deck over the table", () => {
    const { p, table } = project();
    const deck = addTokenSet(p, table.id, "Monster tokens")!;
    const template = p.components.find((c) => c.id === deck.template)!;
    expect([template.kind, template.shape, template.name]).toEqual([
      "token",
      { kind: "ellipse" },
      "Monster tokens",
    ]);
    expect(deck.table).toBe(table.id);
    expect(p.decks).toContain(deck);
  });

  it("takes copies from the table's Count column", () => {
    const { p, table } = project();
    const deck = addTokenSet(p, table.id, "Set")!;
    expect(deck.countColumn).toBe(table.columns.find((c) => c.name === "Count")!.id);
    expect(expandDeck(p, deck, { locale: "en", fallback: "en" }).cards).toHaveLength(6);
  });

  it("labels the token from the table's name column", () => {
    const { p, table } = project();
    table.columns.find((c) => c.name === "Name")!.name = "Монстр";
    const deck = addTokenSet(p, table.id, "Set")!;
    const label = p.components
      .find((c) => c.id === deck.template)!
      .face.children.find((n) => n.name === "Name");
    expect(label?.type === "text" && label.content).toEqual([{ t: "field", name: "Монстр" }]);
  });

  it("does nothing for a missing table", () => {
    const { p } = project();
    expect(addTokenSet(p, "nope", "Set")).toBeUndefined();
  });

  it("tells token sets from card decks", () => {
    const { p, table, starter } = project();
    addColumn(table, "Extra", "text");
    expect(isTokenSet(p, starter)).toBe(false);
    expect(isTokenSet(p, addTokenSet(p, table.id, "Set")!)).toBe(true);
  });
});
