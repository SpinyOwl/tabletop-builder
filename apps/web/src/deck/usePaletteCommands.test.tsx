import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { createProject, type Project } from "@ttb/core";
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
  const grid = within(await screen.findByRole("listbox"));
  const table = async () => ((await platform.projects.load(project.id)) as Project).tables[0]!;
  return { grid, table };
}

/** Opens the palette, types the query and runs the first item found. */
function runCommand(query: string) {
  fireEvent.keyDown(window, { key: "k", ctrlKey: true });
  const input = screen.getByRole("combobox", { name: "Найти ресурс или команду" });
  fireEvent.change(input, { target: { value: query } });
  fireEvent.keyDown(input, { key: "Enter" });
  return input;
}

const labels = () =>
  within(screen.getByRole("listbox", { name: "Deck" }))
    .getAllByRole("option")
    .map((o) => o.getAttribute("aria-label"));

describe("deck commands in the palette", () => {
  it("opens a card found by name in the large view", async () => {
    await openDeck();
    const input = runCommand("открыть карту");
    expect(input.getAttribute("placeholder")).toBe("Имя карты…");
    expect(within(screen.getByRole("dialog")).getByText("Карты")).toBeTruthy();
    fireEvent.change(input, { target: { value: "heal" } });
    const found = within(screen.getByRole("dialog")).getByRole("option", { selected: true });
    expect(found.textContent).toContain("карта 3");
    fireEvent.keyDown(input, { key: "Enter" });
    expect(screen.getByRole("dialog", { name: "Heal" })).toBeTruthy();
  });

  it("changes the selected card's copies and duplicates its row", async () => {
    const { grid, table } = await openDeck();
    fireEvent.click(grid.getByRole("option", { name: "Ice wall" }));
    runCommand("добавить копию ice");
    expect(await grid.findByRole("option", { name: "Ice wall ×2" })).toBeTruthy();
    runCommand("убрать копию");
    expect(await grid.findByRole("option", { name: "Ice wall" })).toBeTruthy();
    runCommand("дублировать");
    await waitFor(async () => expect((await table()).rows).toHaveLength(4));
  });

  it("offers card commands only while a card is selected", async () => {
    await openDeck();
    fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    fireEvent.change(screen.getByRole("combobox", { name: "Найти ресурс или команду" }), {
      target: { value: "PNG" },
    });
    expect(screen.getByText("Ничего не найдено.")).toBeTruthy();
  });

  it("deals a hand", async () => {
    await openDeck();
    runCommand("раздать руку");
    expect(screen.getByRole("dialog", { name: "Рука" })).toBeTruthy();
  });

  it("toggles the cards with problems", async () => {
    await openDeck((p) => {
      const table = p.tables[0]!;
      const count = table.columns.find((c) => c.id === p.decks[0]!.countColumn)!;
      table.rows[1]!.cells[count.id] = "two";
    });
    runCommand("только карты с проблемами");
    expect(labels()).toEqual(["Heal"]);
    runCommand("показать все карты");
    expect(labels()).toHaveLength(3);
  });
});
