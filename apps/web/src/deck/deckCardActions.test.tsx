import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { createProject, expandDeck, type Project } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { usePreviewRows } from "../editor/preview/previewRowStore";
import { renderApp } from "../test/renderApp";
import { previewIndex } from "./deckCardActions";

afterEach(() => {
  cleanup();
  localStorage.clear();
  usePreviewRows.setState({ picks: {}, cardOnly: false });
});

async function openDeck() {
  const platform = createMemoryPlatform();
  const project = createProject("Spells", "deck");
  await platform.projects.save(project);
  const deck = project.decks[0]!;
  const app = renderApp(`/p/${project.id}/d/${deck.id}`, platform);
  await screen.findByText("6 карт из 3 строк");
  const table = async () => ((await platform.projects.load(project.id)) as Project).tables[0]!;
  return { project, deck, router: app.router, table };
}

const tile = (name: string) => within(screen.getByRole("listbox")).getByRole("option", { name });

describe("previewIndex", () => {
  it("counts the card among the deck's cards of its template", () => {
    const project = createProject("Spells", "deck");
    const { cards } = expandDeck(project, project.decks[0]!, { locale: "en", fallback: "en" });
    expect(cards.map((card) => previewIndex(cards, card))).toEqual([1, 2, 3, 4, 5, 6]);
  });
});

describe("deck card actions", () => {
  it("opens the double-clicked card large and stays in the deck", async () => {
    const { deck, router } = await openDeck();
    fireEvent.doubleClick(tile("Heal ×3"));
    expect(screen.getByRole("dialog", { name: "Heal" })).toBeTruthy();
    expect(router.state.location.pathname).toMatch(`/d/${deck.id}`);
  });

  it("edits the template with the focused card on F2", async () => {
    const { project, deck, router } = await openDeck();
    const heal = tile("Heal ×3");
    heal.focus();
    fireEvent.keyDown(heal, { key: "F2" });
    const component = project.components[0]!;
    await waitFor(() => expect(router.state.location.pathname).toMatch(`/c/${component.id}`));
    expect(usePreviewRows.getState().picks[component.id]).toEqual({ deck: deck.id, index: 3 });
    expect(usePreviewRows.getState().cardOnly).toBe(false);
  });

  it("edits only the card from its context menu", async () => {
    const { project, router } = await openDeck();
    fireEvent.contextMenu(tile("Ice wall"), { clientX: 40, clientY: 50 });
    const menu = screen.getByRole("menu", { name: "Действия с картой" });
    expect(document.activeElement?.textContent).toMatch("Открыть крупно");
    fireEvent.click(within(menu).getByRole("menuitem", { name: "Править только эту карту" }));
    await waitFor(() => expect(router.state.location.pathname).toMatch("/c/"));
    expect(usePreviewRows.getState().cardOnly).toBe(true);
    expect(usePreviewRows.getState().picks[project.components[0]!.id]?.index).toBe(6);
  });

  it("opens the menu from the keyboard and closes it with Escape", async () => {
    await openDeck();
    const heal = tile("Heal ×3");
    heal.focus();
    fireEvent.keyDown(heal, { key: "F10", shiftKey: true });
    const menu = screen.getByRole("menu", { name: "Действия с картой" });
    fireEvent.keyDown(document.activeElement!, { key: "ArrowUp" });
    expect(document.activeElement?.textContent).toMatch("Сохранить PNG карты");
    fireEvent.keyDown(menu, { key: "Escape" });
    expect(screen.queryByRole("menu", { name: "Действия с картой" })).toBeNull();
  });

  it("opens the card's row in its table", async () => {
    const { project, router } = await openDeck();
    fireEvent.click(tile("Fireball ×2"));
    fireEvent.click(screen.getByRole("button", { name: "Строка в таблице" }));
    const table = project.tables[0]!;
    await waitFor(() => expect(router.state.location.pathname).toMatch(`/t/${table.id}`));
    expect(router.state.location.search).toBe(`?row=${table.rows[0]!.id}`);
  });

  it("shows F2 next to the template edit in the card's menu", async () => {
    await openDeck();
    fireEvent.contextMenu(tile("Ice wall"), { clientX: 40, clientY: 50 });
    const edit = screen.getByRole("menuitem", { name: /Править шаблон с этой картой/ });
    expect(edit.textContent).toMatch("F2");
  });

  it("still edits on E, kept as a second key", async () => {
    const { router } = await openDeck();
    const ice = tile("Ice wall");
    ice.focus();
    fireEvent.keyDown(ice, { key: "e" });
    await waitFor(() => expect(router.state.location.pathname).toMatch("/c/"));
  });

  it("duplicates the card's row right below it", async () => {
    const { table } = await openDeck();
    fireEvent.click(tile("Fireball ×2"));
    fireEvent.click(screen.getByRole("button", { name: "Действия с картой" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Дублировать строку" }));
    expect(await screen.findByText("8 карт из 4 строк")).toBeTruthy();
    await waitFor(async () => {
      const rows = (await table()).rows;
      expect(rows).toHaveLength(4);
      expect(rows[1]!.cells).toEqual(rows[0]!.cells);
    });
  });
});
