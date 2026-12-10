import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { createProject, expandDeck, type Project } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { renderApp } from "../test/renderApp";
import { hasOwnEdits, rowProblems } from "./cardProblems";

afterEach(() => {
  cleanup();
  localStorage.clear();
});

const t = (key: string, params?: Record<string, unknown>) =>
  `${key} ${JSON.stringify(params ?? {})}`;

function spells(prepare?: (project: Project) => void) {
  const project = createProject("Spells", "deck");
  prepare?.(project);
  const deck = project.decks[0]!;
  const table = project.tables[0]!;
  return { project, deck, table };
}

const countColumn = (project: Project) => project.decks[0]!.countColumn!;

describe("rowProblems", () => {
  it("puts drawn-card issues, deck problems and missing translations under their row", () => {
    const { project, deck, table } = spells((p) => {
      const tb = p.tables[0]!;
      tb.rows[1]!.cells[countColumn(p)] = "two";
      const name = tb.columns[0]!;
      name.translatable = true;
      tb.rows[2]!.cells[name.id] = { en: "Ice wall" };
    });
    const req = { locale: "ru", fallback: "en" };
    const { cards, problems } = expandDeck(project, deck, req);
    const issues = [
      { kind: "overflow" as const, deck: deck.id, card: 1, layer: "Text" },
      { kind: "missingImage" as const, deck: "other", card: 1, layer: "Art" },
    ];
    const found = rowProblems({ deck, table, cards, problems, issues, req }, t as never);
    const [fire, heal, ice] = table.rows.map((r) => found.get(r.id) ?? []);
    expect(fire).toEqual([
      'deck.issueOverflow {"layer":"Text"}',
      expect.stringMatching(/Untranslated/),
    ]);
    expect(heal).toEqual(["deck.issueBadCount {}", expect.stringMatching(/Untranslated/)]);
    expect(ice).toEqual([expect.stringMatching(/Untranslated.*"locale":"ru".*"columns":"Name"/)]);
  });

  it("finds nothing in a clean deck and no own edits", () => {
    const { project, deck, table } = spells();
    const req = { locale: "en", fallback: "en" };
    const { cards, problems } = expandDeck(project, deck, req);
    expect(rowProblems({ deck, table, cards, problems, issues: [], req }, t as never).size).toBe(0);
    expect(hasOwnEdits(deck, table.rows[0]!.id)).toBe(false);
  });
});

async function openDeck(prepare: (project: Project) => void) {
  const platform = createMemoryPlatform();
  const project = createProject("Spells", "deck");
  prepare(project);
  await platform.projects.save(project);
  renderApp(`/p/${project.id}/d/${project.decks[0]!.id}`, platform);
  return within(await screen.findByRole("listbox"));
}

describe("problem marks in the deck tab", () => {
  it("marks the card, lists its problems and filters to such cards", async () => {
    const grid = await openDeck((p) => {
      p.tables[0]!.rows[1]!.cells[countColumn(p)] = "two";
    });
    const heal = grid.getByRole("option", { name: "Heal" });
    expect(within(heal).getByRole("img", { name: "Число копий — не целое число" })).toBeTruthy();
    fireEvent.click(heal);
    const list = screen.getByRole("list", { name: "Проблемы карты" });
    expect(within(list).getByText("Число копий — не целое число")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Только с проблемами: 1" }));
    expect(grid.getAllByRole("option").map((o) => o.getAttribute("aria-label"))).toEqual(["Heal"]);
  });

  it("marks a card with its own edits and offers no filter without problems", async () => {
    const grid = await openDeck((p) => {
      const rowId = p.tables[0]!.rows[0]!.id;
      const node = p.components[0]!.face.children[0]!;
      p.decks[0]!.overrides[rowId] = { [node.id]: { name: "Mine" } } as never;
    });
    const fire = grid.getByRole("option", { name: "Fireball ×2" });
    expect(
      within(fire).getByRole("img", { name: "У карты свои правки поверх шаблона" }),
    ).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Только с проблемами/ })).toBeNull();
  });
});
