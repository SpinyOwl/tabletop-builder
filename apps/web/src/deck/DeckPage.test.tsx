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
    const tiles = within(screen.getByRole("list")).getAllByRole("listitem");
    expect(tiles.map((tile) => tile.getAttribute("aria-label"))).toEqual([
      "Fireball ×2",
      "Heal ×3",
      "Ice wall",
    ]);
  });

  it("draws every copy apart and captions it with its copy number", async () => {
    await openDeck();
    await screen.findByText("6 карт из 3 строк");
    fireEvent.click(screen.getByRole("button", { name: "Каждая копия отдельно" }));
    const grid = screen.getByRole("list");
    expect(within(grid).getAllByRole("listitem")).toHaveLength(6);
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
    const first = () => screen.getAllByRole("listitem")[0]!.textContent;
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

describe("deck view settings", () => {
  it("shows the backs, or says the deck has none", async () => {
    await openDeck();
    await screen.findByText("6 карт из 3 строк");
    fireEvent.click(screen.getByRole("button", { name: "Рубашка" }));
    expect(await screen.findAllByText("Нет рубашки")).toHaveLength(3);
    expect(document.querySelectorAll(".deck-face svg")).toHaveLength(0);
  });

  it("draws the face and the deck's back side by side", async () => {
    await openDeck((project) => {
      project.components.push(createComponent("card", { id: "back", name: "Back" }));
      project.decks[0]!.back = "back";
    });
    await screen.findByText("6 карт из 3 строк");
    fireEvent.click(screen.getByRole("button", { name: "Обе" }));
    await waitFor(() => expect(document.querySelectorAll(".deck-face svg")).toHaveLength(6));
    expect(screen.getByRole("list").dataset.side).toBe("both");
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
      screen.getAllByRole("listitem").map((tile) => tile.getAttribute("aria-label"));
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
