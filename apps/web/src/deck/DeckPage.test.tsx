import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { createProject, type Project } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { renderApp } from "../test/renderApp";

afterEach(cleanup);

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
  it("draws every copy of every row", async () => {
    await openDeck();
    expect(await screen.findByText("6 карт из 3 строк")).toBeTruthy();
    const grid = screen.getByRole("list");
    expect(within(grid).getAllByRole("listitem")).toHaveLength(6);
    expect(within(grid).getAllByText("Fireball")).toHaveLength(2);
  });

  it("captions cards with the row name and the copy number of repeated rows", async () => {
    await openDeck();
    await screen.findByText("6 карт из 3 строк");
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
