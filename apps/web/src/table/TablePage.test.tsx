import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, within } from "@testing-library/react";
import { createProject, type Project } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { renderApp } from "../test/renderApp";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

// jsdom has no layout; the virtual grid needs a viewport to render rows into.
beforeEach(() => {
  vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(600);
  vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(800);
});

async function openTable(prepare?: (project: Project) => void) {
  const platform = createMemoryPlatform();
  const project = createProject("Spells", "deck");
  prepare?.(project);
  await platform.projects.save(project);
  renderApp(`/p/${project.id}/t/${project.tables[0]!.id}`, platform);
  return project;
}

describe("table page", () => {
  it("shows typed columns and every row", async () => {
    await openTable();
    const grid = await screen.findByRole("table");
    const headers = within(grid)
      .getAllByRole("columnheader")
      .map((h) => h.textContent);
    expect(headers).toEqual(["#", "Name", "Cost", "Text", "Count"]);
    expect(within(grid).getByText("Fireball")).toBeTruthy();
    expect(within(grid).getAllByRole("row")).toHaveLength(4);
    expect(screen.getAllByTitle("Число")).toHaveLength(2);
  });

  it("marks translatable columns and untranslated cells", async () => {
    await openTable((project) => {
      project.locales = ["en", "ru"];
      const table = project.tables[0]!;
      table.columns[0]!.translatable = true;
      table.rows[0]!.cells[table.columns[0]!.id] = { ru: "Огненный шар" };
    });
    const grid = await screen.findByRole("table");
    expect(within(grid).getByText("en · ru")).toBeTruthy();
    expect(grid.querySelectorAll(".tg-missing")).toHaveLength(1);
  });

  it("says when the table is gone", async () => {
    const platform = createMemoryPlatform();
    const project = createProject("Spells");
    await platform.projects.save(project);
    renderApp(`/p/${project.id}/t/missing`, platform);
    expect(await screen.findByText(/Таблица не найдена/)).toBeTruthy();
  });
});
