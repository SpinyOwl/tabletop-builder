import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { createProject } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { useKeymap } from "../keymap/keymapStore";
import { renderApp } from "../test/renderApp";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  useKeymap.getState().replaceAll({});
});

// jsdom has no layout; the virtual grid needs a viewport to render rows into.
beforeEach(() => {
  vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(600);
  vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(800);
});

describe("table keys from the keymap", () => {
  it("edits a cell with a rebound key", async () => {
    const platform = createMemoryPlatform();
    const project = createProject("Spells", "deck");
    await platform.projects.save(project);
    renderApp(`/p/${project.id}/t/${project.tables[0]!.id}`, platform);
    const grid = await screen.findByRole("grid");
    act(() => useKeymap.getState().setKeys("table.edit", ["F4"]));
    fireEvent.mouseDown(within(grid).getByText("Fireball"));
    fireEvent.keyDown(grid, { key: "F2", code: "F2" });
    expect(within(grid).queryByRole("textbox")).toBeNull();
    fireEvent.keyDown(grid, { key: "F4", code: "F4" });
    await waitFor(() => expect(within(grid).getByRole("textbox")).toBeTruthy());
  });
});
