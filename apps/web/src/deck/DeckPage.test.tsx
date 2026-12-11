import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { createComponent, createProject, type Project } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { renderApp } from "../test/renderApp";

afterEach(() => {
  cleanup();
  localStorage.clear();
});

async function openDeck(prepare?: (project: Project) => void) {
  const platform = createMemoryPlatform();
  const project = createProject("Spells", "deck");
  prepare?.(project);
  await platform.projects.save(project);
  renderApp(`/p/${project.id}/d/${project.decks[0]!.id}`, platform);
  const saved = async () => ((await platform.projects.load(project.id)) as Project).decks[0]!;
  return { project, saved };
}

describe("deck page", () => {
  it("stacks the copies of each row by default", async () => {
    await openDeck();
    expect(await screen.findByText("6 карт из 3 строк")).toBeTruthy();
    const tiles = within(screen.getByRole("listbox")).getAllByRole("option");
    expect(tiles.map((tile) => tile.getAttribute("aria-label"))).toEqual([
      "Fireball ×2",
      "Heal ×3",
      "Ice wall",
    ]);
  });

  it("draws every copy apart and captions it with its copy number", async () => {
    await openDeck();
    await screen.findByText("6 карт из 3 строк");
    fireEvent.click(screen.getByRole("button", { name: "Вид" }));
    fireEvent.click(screen.getByRole("button", { name: "Отдельно" }));
    expect(within(screen.getByRole("listbox")).getAllByRole("option")).toHaveLength(6);
    const captions = [...document.querySelectorAll(".deck-caption")].map((el) => el.textContent);
    expect(captions).toEqual([
      "Fireball (1)",
      "Fireball (2)",
      "Heal (1)",
      "Heal (2)",
      "Heal (3)",
      "Ice wall",
    ]);
  });

  it("drops the copies column and saves the deck", async () => {
    const { saved } = await openDeck();
    fireEvent.change(await screen.findByLabelText("Число копий"), { target: { value: "" } });
    expect(await screen.findByText("3 карт из 3 строк")).toBeTruthy();
    await waitFor(async () => expect((await saved()).countColumn).toBeUndefined());
  });

  it("keeps only the rows the filter passes", async () => {
    const { saved } = await openDeck();
    await screen.findByText("6 карт из 3 строк");
    fireEvent.click(screen.getByRole("button", { name: "Условие" }));
    fireEvent.change(screen.getByLabelText("Поле"), { target: { value: "Cost" } });
    fireEvent.change(screen.getByLabelText("Сравнение"), { target: { value: "gt" } });
    fireEvent.change(screen.getByLabelText("Значение"), { target: { value: "2" } });
    expect(await screen.findByText("3 карт из 3 строк")).toBeTruthy();
    await waitFor(async () =>
      expect((await saved()).filter).toEqual({
        kind: "when",
        combine: "and",
        conditions: [{ field: "Cost", op: "gt", value: 2 }],
      }),
    );
  });

  it("shows the cards in the preview language", async () => {
    await openDeck((project) => {
      project.locales = ["en", "ru"];
      const table = project.tables[0]!;
      const name = table.columns[0]!;
      name.translatable = true;
      table.rows[0]!.cells[name.id] = { en: "Fireball", ru: "Огненный шар" };
    });
    await screen.findByText("6 карт из 3 строк");
    fireEvent.click(screen.getByRole("button", { name: "RU" }));
    const first = () => within(screen.getByRole("listbox")).getAllByRole("option")[0]!.textContent;
    await waitFor(() => expect(first()).toMatch(/Огненный\s*шар/));
  });

  it("says when the deck is gone", async () => {
    const platform = createMemoryPlatform();
    const project = createProject("Spells", "deck");
    await platform.projects.save(project);
    renderApp(`/p/${project.id}/d/nope`, platform);
    expect(await screen.findByText(/Колода не найдена/)).toBeTruthy();
  });
});

describe("deck card selection", () => {
  it("selects a card, shows its row and edits the table", async () => {
    await openDeck();
    await screen.findByText("6 карт из 3 строк");
    fireEvent.click(screen.getByRole("option", { name: "Heal ×3" }));
    expect(screen.getByRole("option", { name: "Heal ×3" }).getAttribute("aria-selected")).toBe(
      "true",
    );
    expect(screen.getByText("карта 3 из 6 · копия 1 из 3")).toBeTruthy();
    expect(screen.getByText("Heal · карта 3 из 6")).toBeTruthy();
    const name = screen.getByLabelText("Name");
    fireEvent.change(name, { target: { value: "Big heal" } });
    fireEvent.keyDown(name, { key: "Enter" });
    expect(await screen.findByRole("option", { name: "Big heal ×3" })).toBeTruthy();
  });

  it("moves the selection with the arrow keys", async () => {
    await openDeck();
    await screen.findByText("6 карт из 3 строк");
    const first = screen.getByRole("option", { name: "Fireball ×2" });
    expect(first.tabIndex).toBe(0);
    first.focus();
    fireEvent.keyDown(first, { key: "ArrowRight" });
    expect(document.activeElement?.getAttribute("aria-label")).toBe("Heal ×3");
    fireEvent.keyDown(document.activeElement!, { key: "End" });
    expect(screen.getByRole("option", { name: "Ice wall" }).getAttribute("aria-selected")).toBe(
      "true",
    );
  });
});

describe("large card view", () => {
  it("opens with Enter, pages, turns over and closes on the last card", async () => {
    await openDeck();
    await screen.findByText("6 карт из 3 строк");
    const first = screen.getByRole("option", { name: "Fireball ×2" });
    fireEvent.click(first);
    fireEvent.keyDown(first, { key: "Enter" });
    const viewer = screen.getByRole("dialog", { name: "Fireball" });
    expect(within(viewer).getByText("1 из 3")).toBeTruthy();
    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(screen.getByRole("dialog", { name: "Heal" })).toBeTruthy();
    const back = within(screen.getByRole("dialog")).getByRole("button", { name: "Рубашка" });
    fireEvent.keyDown(window, { key: " " });
    expect(back.getAttribute("aria-pressed")).toBe("true");
    expect(within(screen.getByRole("dialog")).getByText("Нет рубашки")).toBeTruthy();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("option", { name: "Heal ×3" }).getAttribute("aria-selected")).toBe(
      "true",
    );
  });

  it("opens from the corner button and picks cards from the strip", async () => {
    await openDeck();
    await screen.findByText("6 карт из 3 строк");
    const ice = screen.getByRole("option", { name: "Ice wall" });
    fireEvent.click(within(ice).getByRole("button", { name: "Открыть крупно" }));
    const viewer = screen.getByRole("dialog", { name: "Ice wall" });
    expect(within(viewer).getByText("Block for **1 turn**.")).toBeTruthy();
    fireEvent.click(within(viewer).getByRole("button", { name: "Fireball" }));
    expect(screen.getByRole("dialog", { name: "Fireball" })).toBeTruthy();
  });
});

describe("deck view settings", () => {
  it("shows the backs, or says the deck has none", async () => {
    await openDeck();
    await screen.findByText("6 карт из 3 строк");
    fireEvent.click(screen.getByRole("button", { name: "Рубашка" }));
    expect(await screen.findAllByText("Нет рубашки")).toHaveLength(3);
    expect(document.querySelectorAll(".deck-face > svg")).toHaveLength(0);
  });

  it("draws the face and the template's shared back side by side", async () => {
    await openDeck((project) => {
      project.components.push(createComponent("card", { id: "back", name: "Back" }));
      const template = project.components.find((c) => c.id === project.decks[0]!.template)!;
      template.sharedBack = "back";
    });
    await screen.findByText("6 карт из 3 строк");
    fireEvent.click(screen.getByRole("button", { name: "Обе" }));
    await waitFor(() => expect(document.querySelectorAll(".deck-face > svg")).toHaveLength(6));
    expect(document.querySelector<HTMLElement>(".deck-grid")!.dataset.side).toBe("both");
  });

  it("sizes the cards with the slider and Ctrl + wheel", async () => {
    await openDeck();
    await screen.findByText("6 карт из 3 строк");
    const scroller = document.querySelector<HTMLElement>(".deck-scroll")!;
    fireEvent.change(screen.getByLabelText("Размер карт"), { target: { value: "204" } });
    expect(scroller.style.getPropertyValue("--card-size")).toBe("204px");
    fireEvent.wheel(scroller, { deltaY: -100, ctrlKey: true });
    expect(scroller.style.getPropertyValue("--card-size")).toBe("216px");
    fireEvent.wheel(scroller, { deltaY: 100 });
    expect(scroller.style.getPropertyValue("--card-size")).toBe("216px");
    expect(screen.getByLabelText<HTMLInputElement>("Размер карт").value).toBe("216");
  });

  it("finds, orders and groups the cards without changing the deck", async () => {
    const { saved } = await openDeck();
    await screen.findByText("6 карт из 3 строк");
    const labels = () =>
      within(screen.getByRole("listbox"))
        .getAllByRole("option")
        .map((tile) => tile.getAttribute("aria-label"));
    fireEvent.click(screen.getByRole("button", { name: "Вид" }));
    fireEvent.change(screen.getByLabelText("Порядок"), {
      target: { value: (await saved()).countColumn },
    });
    expect(labels()).toEqual(["Ice wall", "Fireball ×2", "Heal ×3"]);
    fireEvent.change(screen.getByLabelText("Найти карту"), { target: { value: "hp" } });
    expect(labels()).toEqual(["Heal ×3"]);
    expect(screen.getByText("3 из 6 карт")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Найти карту"), { target: { value: "zzz" } });
    expect(screen.getByText("Ни одна карта не подходит под поиск.")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Найти карту"), { target: { value: "" } });
    fireEvent.change(screen.getByLabelText("Группы"), {
      target: { value: (await saved()).countColumn },
    });
    const heads = [...document.querySelectorAll<HTMLElement>(".deck-group-head")];
    expect(heads.map((h) => h.textContent)).toEqual(["1карт: 1", "2карт: 2", "3карт: 3"]);
    fireEvent.click(heads[0]!);
    expect(labels()).toEqual(["Fireball ×2", "Heal ×3"]);
    expect((await saved()).filter).toBeUndefined();
  });
});
