import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, screen, within } from "@testing-library/react";
import { createComponent, createProject } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { useKeymap } from "../keymap/keymapStore";
import { stubLayoutApis } from "../test/layout";
import { renderApp } from "../test/renderApp";
import { useTabs } from "./tabsStore";

beforeAll(stubLayoutApis);

afterEach(() => {
  cleanup();
  localStorage.clear();
  useKeymap.getState().replaceAll({});
  useTabs.setState({ projectId: null, tabs: [] });
});

async function openWorkbench() {
  const platform = createMemoryPlatform();
  const project = createProject("Spells", "deck");
  project.components.push(createComponent("token", { name: "Coin" }));
  await platform.projects.save(project);
  renderApp(`/p/${project.id}`, platform);
  await screen.findByRole("tree");
  const titles = () =>
    within(screen.getByRole("tablist", { name: "Открытые вкладки" }))
      .queryAllByRole("tab")
      .map((t) => t.textContent?.replace("×", ""));
  return { titles };
}

const press = (init: KeyboardEventInit) => fireEvent.keyDown(window, init);

describe("workbench keys from the keymap", () => {
  it("closes a tab with a rebound key", async () => {
    const { titles } = await openWorkbench();
    const pin = (name: string) =>
      fireEvent.doubleClick(screen.getAllByRole("treeitem", { name }).at(-1)!);
    pin("Coin");
    pin("Deck template");
    expect(titles()).toEqual(["Coin", "Deck template"]);
    act(() => useKeymap.getState().setKeys("tabs.close", ["F9"]));
    press({ key: "w", code: "KeyW", altKey: true });
    expect(titles()).toEqual(["Coin", "Deck template"]);
    press({ key: "F9", code: "F9" });
    expect(titles()).toEqual(["Coin"]);
  });

  it("shows the current keys in the ☰ menu", async () => {
    await openWorkbench();
    act(() => useKeymap.getState().setKeys("panels.explorer", ["CmdOrCtrl+Shift+E"]));
    fireEvent.click(screen.getByRole("button", { name: "Меню" }));
    const item = screen.getByRole("menuitem", { name: /Дерево проекта/ });
    expect(item.textContent).toContain("Ctrl+Shift+E");
  });

  it("renames in the tree with a rebound key", async () => {
    await openWorkbench();
    act(() => useKeymap.getState().setKeys("tree.rename", ["F3"]));
    const row = screen.getAllByRole("treeitem", { name: "Coin" }).at(-1)!;
    fireEvent.keyDown(row, { key: "F2", code: "F2" });
    const tree = screen.getByRole("tree");
    expect(within(tree).queryByDisplayValue("Coin")).toBeNull();
    fireEvent.keyDown(row, { key: "F3", code: "F3" });
    expect(within(tree).getByDisplayValue("Coin")).toBeTruthy();
  });
});
