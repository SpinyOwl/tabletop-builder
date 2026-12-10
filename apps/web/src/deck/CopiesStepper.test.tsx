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
  await screen.findByRole("listbox");
  const saved = async () => (await platform.projects.load(project.id)) as Project;
  return { saved };
}

const tile = (name: string) => within(screen.getByRole("listbox")).getByRole("option", { name });
const stepperOf = (name: string) => screen.getAllByRole("group", { name: `Копии карты «${name}»` });

describe("copies on deck cards", () => {
  it("adds a copy from the tile and removes one from the sidebar", async () => {
    await openDeck();
    await screen.findByText("6 карт из 3 строк");
    fireEvent.click(
      within(stepperOf("Fireball")[0]!).getByRole("button", { name: "Добавить копию" }),
    );
    expect(await screen.findByText("7 карт из 3 строк")).toBeTruthy();
    fireEvent.click(tile("Fireball ×3"));
    const sidebar = stepperOf("Fireball").at(-1)!;
    expect(within(sidebar).getByText("×3")).toBeTruthy();
    fireEvent.click(within(sidebar).getByRole("button", { name: "Убрать копию" }));
    expect(await screen.findByText("6 карт из 3 строк")).toBeTruthy();
  });

  it("changes copies with + − and drops the card with Delete", async () => {
    await openDeck();
    await screen.findByText("6 карт из 3 строк");
    tile("Heal ×3").focus();
    fireEvent.keyDown(tile("Heal ×3"), { key: "+" });
    expect(await screen.findByRole("option", { name: "Heal ×4" })).toBeTruthy();
    fireEvent.keyDown(tile("Heal ×4"), { key: "-" });
    fireEvent.keyDown(await screen.findByRole("option", { name: "Heal ×3" }), { key: "Delete" });
    expect(await screen.findByText("3 карт из 3 строк")).toBeTruthy();
    expect(screen.queryByRole("option", { name: /Heal/ })).toBeNull();
  });

  it("adds a «Копии» column when the deck counts none, in one undo step", async () => {
    const { saved } = await openDeck((project) => delete project.decks[0]!.countColumn);
    await screen.findByText("3 карт из 3 строк");
    fireEvent.contextMenu(tile("Ice wall"));
    fireEvent.click(screen.getByRole("menuitem", { name: /^Добавить копию/ }));
    expect(await screen.findByText("4 карт из 3 строк")).toBeTruthy();
    await waitFor(async () => {
      const project = await saved();
      const column = project.tables[0]!.columns.find((c) => c.name === "Копии");
      expect(column?.type).toBe("number");
      expect(project.decks[0]!.countColumn).toBe(column?.id);
    });
    fireEvent.click(screen.getByRole("button", { name: "Отменить" }));
    expect(await screen.findByText("3 карт из 3 строк")).toBeTruthy();
    await waitFor(async () => {
      const project = await saved();
      expect(project.tables[0]!.columns.some((c) => c.name === "Копии")).toBe(false);
      expect(project.decks[0]!.countColumn).toBeUndefined();
    });
  });

  it("offers no copy controls for a table that follows a Google Sheet", async () => {
    await openDeck((project) => {
      project.tables[0]!.source = {
        kind: "gsheet",
        url: "https://example.com",
        sheet: "",
      } as never;
    });
    await screen.findByText("6 карт из 3 строк");
    expect(screen.queryAllByRole("group", { name: /Копии карты/ })).toHaveLength(0);
  });
});
