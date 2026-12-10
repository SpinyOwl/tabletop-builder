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

const file = (name: string, text: string) => [
  { name, type: "text/csv", data: new TextEncoder().encode(text) },
];

async function setup() {
  const platform = createMemoryPlatform();
  const project = createProject("Spells", "deck");
  await platform.projects.save(project);
  const saved = async () => (await platform.projects.load(project.id)) as Project;
  return { platform, project, saved };
}

describe("CSV in the table tab", () => {
  it("exports the table and imports a file after a preview", async () => {
    const { platform, project, saved } = await setup();
    const table = project.tables[0]!;
    let exported = "";
    platform.files.saveAs = async (_n, data) => void (exported = new TextDecoder().decode(data));
    renderApp(`/p/${project.id}/t/${table.id}`, platform);
    fireEvent.click(await screen.findByRole("button", { name: "CSV" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Выгрузить CSV" }));
    await waitFor(() => expect(exported).toContain("#id,Name,Cost,Text,Count"));

    const first = table.rows[0]!.id;
    platform.files.pick = async () => file("more.csv", `#id,Cost,Tier\n${first},9,1\n,1,2`);
    fireEvent.click(screen.getByRole("button", { name: "CSV" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Загрузить CSV…" }));
    expect(
      await screen.findByText(/Добавится строк: 1, изменится: 1, в корзину: 0, новых колонок: 1/),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole("radio", { name: /Заменить/ }));
    expect(screen.getByText(/в корзину: 2/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Загрузить" }));
    await waitFor(async () => expect((await saved()).tables[0]!.rows).toHaveLength(2));
    expect((await saved()).tables[0]!.source).toMatchObject({ kind: "csv", fileName: "more.csv" });
  });

  it("creates a table from a CSV file", async () => {
    const { platform, project, saved } = await setup();
    platform.files.pick = async () => file("Monsters.csv", "Name,HP\nOrc,7");
    renderApp(`/p/${project.id}`, platform);
    fireEvent.click(await screen.findByRole("button", { name: "Добавить" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Таблица из CSV…" }));
    expect(await screen.findByRole("grid", { name: "Monsters" })).toBeTruthy();
    await waitFor(async () =>
      expect((await saved()).tables.at(-1)!.columns.map((c) => c.type)).toEqual(["text", "number"]),
    );
  });
});
