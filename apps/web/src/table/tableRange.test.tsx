import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, createEvent, fireEvent, screen, waitFor, within } from "@testing-library/react";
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

async function openGrid() {
  const platform = createMemoryPlatform();
  const project = createProject("Spells", "deck");
  await platform.projects.save(project);
  renderApp(`/p/${project.id}/t/${project.tables[0]!.id}`, platform);
  const grid = await screen.findByRole("grid");
  const saved = async () => ((await platform.projects.load(project.id)) as Project).tables[0]!;
  return { grid, saved };
}

/** Fires a clipboard event on the grid and returns the text it put on the clipboard. */
function copyFrom(grid: HTMLElement, type: "copy" | "cut"): string {
  let text = "";
  const event = createEvent[type](grid);
  Object.defineProperty(event, "clipboardData", {
    value: { setData: (_: string, value: string) => (text = value), getData: () => "" },
  });
  fireEvent(grid, event);
  return text;
}

describe("cell ranges", () => {
  it("stretches with Shift+arrows and copies as tab-separated text", async () => {
    const { grid } = await openGrid();
    fireEvent.mouseDown(within(grid).getByText("Fireball"));
    fireEvent.keyDown(grid, { key: "ArrowRight", shiftKey: true });
    fireEvent.keyDown(grid, { key: "ArrowDown", shiftKey: true });
    expect(grid.querySelectorAll(".tg-in-range")).toHaveLength(4);
    expect(copyFrom(grid, "copy")).toMatch(/^Fireball\t3\n[^\t]+\t\d+$/);
  });

  it("stretches with Shift+click, then cuts and clears the block in one step", async () => {
    const { grid, saved } = await openGrid();
    fireEvent.mouseDown(within(grid).getByText("Fireball"));
    const rows = within(grid).getAllByRole("row");
    fireEvent.mouseDown(within(rows[2]!).getAllByRole("gridcell")[0]!, { shiftKey: true });
    expect(grid.querySelectorAll(".tg-in-range")).toHaveLength(2);
    expect(copyFrom(grid, "cut").split("\n")).toHaveLength(2);
    const name = (await saved()).columns[0]!.id;
    await waitFor(async () => expect((await saved()).rows[1]!.cells[name]).toBeNull());
    expect((await saved()).rows[0]!.cells[name]).toBeNull();
  });

  it("clears every picked cell with Delete", async () => {
    const { grid, saved } = await openGrid();
    fireEvent.mouseDown(within(grid).getByText("Fireball"));
    fireEvent.keyDown(grid, { key: "ArrowDown", shiftKey: true });
    fireEvent.keyDown(grid, { key: "Delete", code: "Delete" });
    const name = (await saved()).columns[0]!.id;
    await waitFor(async () => expect((await saved()).rows[1]!.cells[name]).toBeNull());
    expect((await saved()).rows[0]!.cells[name]).toBeNull();
  });
});
