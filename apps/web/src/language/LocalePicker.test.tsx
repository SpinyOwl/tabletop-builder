import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { createProject, type Project } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { usePreviewLocale } from "../state/previewLocale";
import { renderApp } from "../test/renderApp";

afterEach(() => {
  cleanup();
  localStorage.clear();
  act(() => usePreviewLocale.setState({ chosen: null }));
});

async function openDeck(locales: string[]) {
  const platform = createMemoryPlatform();
  const project = createProject("Spells", "deck");
  project.locales = locales;
  const table = project.tables[0]!;
  const name = table.columns[0]!;
  name.translatable = true;
  table.rows.forEach((row, i) => {
    const en = row.cells[name.id] as string;
    row.cells[name.id] = i === 0 ? { en, ru: "Огненный шар" } : { en };
  });
  await platform.projects.save(project as Project);
  renderApp(`/p/${project.id}/d/${project.decks[0]!.id}`, platform);
  await screen.findByText("6 карт из 3 строк");
}

const picker = () => screen.getByRole("button", { name: /^Язык просмотра:/ });
const firstCard = () => within(screen.getByRole("listbox")).getAllByRole("option")[0]!.textContent;

describe("content language picker", () => {
  it("keeps one button per language while there are few", async () => {
    await openDeck(["en", "ru", "de"]);
    expect(screen.getByRole("button", { name: "DE" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: /^Язык просмотра:/ })).toBeNull();
  });

  it("lists many languages with how much of each is translated", async () => {
    await openDeck(["en", "ru", "de", "fr"]);
    expect(screen.queryByRole("button", { name: "DE" })).toBeNull();
    fireEvent.click(picker());
    const menu = within(screen.getByRole("menu"));
    const rows = menu.getAllByRole("menuitemradio").map((r) => r.textContent);
    expect(rows[0]).toMatch(/^EN.*основной/);
    expect(rows[1]).toMatch(/^RU.*33 %/);
    expect(rows[2]).toMatch(/^DE.*0 %/);
    fireEvent.click(menu.getByRole("menuitemradio", { name: /^RU/ }));
    expect(screen.queryByRole("menu")).toBeNull();
    await waitFor(() => expect(firstCard()).toMatch(/Огненный\s*шар/));
    expect(picker().textContent).toContain("RU");
  });

  it("searches a long list and opens the project languages", async () => {
    await openDeck(["en", "ru", "de", "fr", "es", "it", "pl", "pt", "ja"]);
    fireEvent.click(picker());
    const search = screen.getByRole("searchbox", { name: "Найти язык" });
    fireEvent.change(search, { target: { value: "pl" } });
    expect(screen.getAllByRole("menuitemradio").map((r) => r.textContent)).toEqual([
      expect.stringMatching(/^PL/),
    ]);
    fireEvent.keyDown(search, { key: "Enter" });
    expect(picker().textContent).toContain("PL");
    fireEvent.click(picker());
    fireEvent.click(screen.getByRole("menuitem", { name: "Языки…" }));
    expect(screen.getByRole("dialog", { name: "Языки проекта" })).toBeTruthy();
  });
});
