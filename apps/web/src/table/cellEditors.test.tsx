import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { addColumn, createProject, type Project } from "@ttb/core";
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

const PORTRAIT = {
  id: "a1",
  name: "ranger.png",
  mime: "image/png",
  size: 1,
  kind: "image" as const,
};

/** The starter table with yes/no, colour and picture columns, the first row filled. */
async function openKinds() {
  const platform = createMemoryPlatform();
  const project = createProject("Spells", "deck");
  const table = project.tables[0]!;
  project.assets.push({ ...PORTRAIT, folder: undefined });
  const ids = (["bool", "color", "image"] as const).map((type) => addColumn(table, type, type).id);
  Object.assign(table.rows[0]!.cells, { [ids[0]!]: true, [ids[1]!]: "#ff0000", [ids[2]!]: "a1" });
  await platform.projects.save(project);
  renderApp(`/p/${project.id}/t/${table.id}`, platform);
  const grid = await screen.findByRole("grid");
  const saved = async () => ((await platform.projects.load(project.id)) as Project).tables[0]!;
  const cell = (row: number, col: number) =>
    within(within(grid).getAllByRole("row")[row + 1]!).getAllByRole("gridcell")[col]!;
  return { grid, saved, cell, ids };
}

describe("cell kinds", () => {
  it("shows a tick, a colour swatch and the picture's name", async () => {
    const { cell } = await openKinds();
    expect(cell(0, 4).querySelector(".tg-tick[data-on='true']")).not.toBeNull();
    expect(cell(1, 4).querySelector(".tg-tick[data-on='false']")).not.toBeNull();
    expect(cell(0, 5).querySelector(".tg-swatch")).not.toBeNull();
    expect(cell(0, 6).textContent).toBe("ranger.png");
  });

  it("flips a yes/no cell with Space", async () => {
    const { grid, cell, saved, ids } = await openKinds();
    fireEvent.mouseDown(cell(1, 4));
    fireEvent.keyDown(grid, { key: " ", code: "Space" });
    await waitFor(async () => expect((await saved()).rows[1]!.cells[ids[0]!]).toBe(true));
  });

  it("keeps a line break typed with Shift+Enter in a text cell", async () => {
    const { cell, saved } = await openKinds();
    fireEvent.doubleClick(cell(0, 2));
    const editor = within(cell(0, 2)).getByRole("textbox");
    expect(editor.tagName).toBe("TEXTAREA");
    fireEvent.change(editor, { target: { value: "Deal 4.\nBurn 1." } });
    fireEvent.keyDown(editor, { key: "Enter", shiftKey: true });
    expect(within(cell(0, 2)).getByRole("textbox")).toBe(editor);
    fireEvent.keyDown(editor, { key: "Enter" });
    const text = (await saved()).columns[2]!.id;
    await waitFor(async () =>
      expect((await saved()).rows[0]!.cells[text]).toBe("Deal 4.\nBurn 1."),
    );
  });

  it("picks a picture from the project's pictures", async () => {
    const { cell, saved, ids } = await openKinds();
    fireEvent.doubleClick(cell(1, 6));
    const select = within(cell(1, 6)).getByRole("combobox");
    expect(
      within(select)
        .getAllByRole("option")
        .map((o) => o.textContent),
    ).toEqual(["— без картинки —", "ranger.png"]);
    fireEvent.change(select, { target: { value: "a1" } });
    await waitFor(async () => expect((await saved()).rows[1]!.cells[ids[2]!]).toBe("a1"));
  });
});
