import { describe, expect, it } from "vitest";
import { createProject, expandDeck } from "@ttb/core";
import { arrangeDeck, type Arrangement } from "./arrangeDeck";

const req = { locale: "en", fallback: "en" };

/** Starter deck: Fireball ×2 (cost 3), Heal ×3 (cost 2), Ice wall ×1 (cost 4). */
function setup() {
  const project = createProject("Spells", "deck");
  const table = project.tables[0]!;
  const { cards } = expandDeck(project, project.decks[0]!, req);
  const col = (name: string) => table.columns.find((c) => c.name === name)!.id;
  return { table, cards, col };
}

const flat: Arrangement = { query: "", sortBy: null, groupBy: null, stacked: false };
const names = (groups: ReturnType<typeof arrangeDeck>) =>
  groups.map((g) =>
    g.tiles.map(
      (t) => `${String(t.card.row.cells[Object.keys(t.card.row.cells)[0]!])}×${t.copies}`,
    ),
  );

describe("arrangeDeck", () => {
  it("keeps deck order with one tile per copy", () => {
    const { table, cards } = setup();
    expect(names(arrangeDeck(cards, table, req, flat))).toEqual([
      ["Fireball×1", "Fireball×1", "Heal×1", "Heal×1", "Heal×1", "Ice wall×1"],
    ]);
  });

  it("stacks the copies of a row", () => {
    const { table, cards } = setup();
    expect(names(arrangeDeck(cards, table, req, { ...flat, stacked: true }))).toEqual([
      ["Fireball×2", "Heal×3", "Ice wall×1"],
    ]);
  });

  it("finds cards by any cell, ignoring case", () => {
    const { table, cards } = setup();
    const found = arrangeDeck(cards, table, req, { ...flat, query: "RESTORE", stacked: true });
    expect(names(found)).toEqual([["Heal×3"]]);
    expect(arrangeDeck(cards, table, req, { ...flat, query: "nothing" })).toEqual([]);
  });

  it("orders numbers as numbers and text by name", () => {
    const { table, cards, col } = setup();
    const byCost = arrangeDeck(cards, table, req, { ...flat, sortBy: col("Cost"), stacked: true });
    expect(names(byCost)).toEqual([["Heal×3", "Fireball×2", "Ice wall×1"]]);
    const byText = arrangeDeck(cards, table, req, { ...flat, sortBy: col("Text"), stacked: true });
    expect(names(byText)).toEqual([["Ice wall×1", "Fireball×2", "Heal×3"]]);
  });

  it("groups by a column in order of first appearance", () => {
    const { table, cards, col } = setup();
    table.rows[2]!.cells[col("Cost")] = 3;
    const groups = arrangeDeck(cards, table, req, { ...flat, groupBy: col("Cost"), stacked: true });
    expect(groups.map((g) => g.label)).toEqual(["3", "2"]);
    expect(names(groups)).toEqual([["Fireball×2", "Ice wall×1"], ["Heal×3"]]);
  });
});
