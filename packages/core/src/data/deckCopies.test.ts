import { describe, expect, it } from "vitest";
import { createProject } from "../model/factory";
import { expandDeck } from "./deck";
import { parseCopies, rowCopies, setRowCopies } from "./deckCopies";

const req = { locale: "en", fallback: "en" };

function deckProject() {
  const project = createProject("Spells", "deck");
  const deck = project.decks[0]!;
  const table = project.tables[0]!;
  return { project, deck, table };
}

describe("parseCopies", () => {
  it("reads blanks as one and rejects what is not a whole number", () => {
    expect([undefined, null, "", 0, 3, "2"].map(parseCopies)).toEqual([1, 1, 1, 0, 3, 2]);
    expect([-1, 1.5, "two"].map(parseCopies)).toEqual([undefined, undefined, undefined]);
  });
});

describe("setRowCopies", () => {
  it("writes the count column the deck already has", () => {
    const { project, deck, table } = deckProject();
    const row = table.rows[2]!;
    setRowCopies(project, deck.id, row.id, 4, "Copies");
    expect(rowCopies(deck, table, row)).toBe(4);
    expect(expandDeck(project, deck, req).cards).toHaveLength(9);
  });

  it("drops the card from the deck at zero copies and keeps the row", () => {
    const { project, deck, table } = deckProject();
    setRowCopies(project, deck.id, table.rows[0]!.id, -2, "Copies");
    expect(expandDeck(project, deck, req).cards).toHaveLength(4);
    expect(table.rows).toHaveLength(3);
  });

  it("adds a number column when the deck has no count column", () => {
    const { project, deck, table } = deckProject();
    delete deck.countColumn;
    setRowCopies(project, deck.id, table.rows[1]!.id, 2.4, "Count");
    const added = table.columns.at(-1)!;
    expect(added).toMatchObject({ name: "Count 2", type: "number" });
    expect(deck.countColumn).toBe(added.id);
    expect(table.rows.map((row) => rowCopies(deck, table, row))).toEqual([1, 2, 1]);
  });

  it("ignores a deck without a table", () => {
    const { project, deck } = deckProject();
    deck.table = "missing";
    expect(() => setRowCopies(project, deck.id, "r", 2, "Copies")).not.toThrow();
  });
});
