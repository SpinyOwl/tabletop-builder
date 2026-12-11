import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { createProject, type Project } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { renderApp } from "../test/renderApp";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

beforeEach(() => {
  vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(600);
  vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(800);
});

async function setup() {
  const platform = createMemoryPlatform();
  const project = createProject("Spells", "deck");
  project.locales = ["en", "ru"];
  const table = project.tables[0]!;
  table.columns[0]!.translatable = true;
  table.rows.forEach(
    (r) => (r.cells[table.columns[0]!.id] = { en: String(r.cells[table.columns[0]!.id]) }),
  );
  await platform.projects.save(project);
  const saved = async () => (await platform.projects.load(project.id)) as Project;
  return { platform, project, table, saved };
}

describe("translation CSV in the table tab", () => {
  it("exports the shown language and imports it back", async () => {
    const { platform, project, table, saved } = await setup();
    let exported = "";
    platform.files.saveAs = async (_name, data) => void (exported = new TextDecoder().decode(data));
    renderApp(`/p/${project.id}/t/${table.id}`, platform);
    expect(screen.queryByRole("menuitem", { name: /перевод/i })).toBeNull();
    fireEvent.click(await screen.findByRole("button", { name: "RU" }));
    fireEvent.click(screen.getByRole("button", { name: "Данные" }));
    fireEvent.click(screen.getByRole("menuitem", { name: /для перевода/ }));
    await waitFor(() => expect(exported).toContain("Name@en,Name@ru"));

    const row = table.rows[0]!.id;
    platform.files.pick = async () => [
      {
        name: "t.csv",
        type: "text/csv",
        data: new TextEncoder().encode(`#id,Name@ru\n${row},Огненный шар`),
      },
    ];
    fireEvent.click(screen.getByRole("button", { name: "Данные" }));
    fireEvent.click(screen.getByRole("menuitem", { name: /Загрузить перевод/ }));
    expect(await screen.findByText(/ячеек 1/)).toBeTruthy();
    await waitFor(async () =>
      expect((await saved()).tables[0]!.rows[0]!.cells[table.columns[0]!.id]).toEqual({
        en: "Fireball",
        ru: "Огненный шар",
      }),
    );
  });

  it("creates the translation table from the tree's Add menu", async () => {
    const { platform, project, saved } = await setup();
    renderApp(`/p/${project.id}`, platform);
    fireEvent.click(await screen.findByRole("button", { name: "Добавить" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Таблица переводов" }));
    await waitFor(async () => expect((await saved()).translationTable).toBeDefined());
    expect(await screen.findByRole("grid", { name: "Переводы" })).toBeTruthy();
  });
});
