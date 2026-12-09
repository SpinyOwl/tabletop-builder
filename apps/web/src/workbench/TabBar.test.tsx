import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { createComponent, createProject, type Project } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { stubLayoutApis } from "../test/layout";
import { renderApp } from "../test/renderApp";
import { useTabs } from "./tabsStore";

beforeAll(stubLayoutApis);

afterEach(() => {
  cleanup();
  localStorage.clear();
  useTabs.setState({ projectId: null, tabs: [] });
});

async function openWorkbench(prepare?: (p: Project) => void) {
  const platform = createMemoryPlatform();
  const project = createProject("Spells", "deck");
  project.components.push(createComponent("token", { name: "Coin" }));
  prepare?.(project);
  await platform.projects.save(project);
  const app = renderApp(`/p/${project.id}`, platform);
  await screen.findByRole("tree");
  const tabs = () => within(screen.getByRole("tablist", { name: "Открытые вкладки" }));
  const titles = () =>
    tabs()
      .queryAllByRole("tab")
      .map((t) => t.textContent?.replace("×", ""));
  const treeItem = (name: string) => screen.getAllByRole("treeitem", { name }).at(-1)!;
  return { ...app, platform, project, tabs, titles, treeItem };
}

describe("editor tabs", () => {
  it("opens a preview tab that the next single click replaces", async () => {
    const { titles, tabs, treeItem } = await openWorkbench();
    expect(titles()).toEqual(["Обзор"]);
    fireEvent.click(treeItem("Deck template"));
    expect(titles()).toEqual(["Deck template"]);
    expect(tabs().getByRole("tab", { name: /Deck template/ }).className).toContain("preview");
    fireEvent.click(treeItem("Coin"));
    expect(titles()).toEqual(["Coin"]);
  });

  it("pins a tab on double click so it stays", async () => {
    const { titles, tabs, treeItem } = await openWorkbench();
    fireEvent.doubleClick(treeItem("Deck template"));
    fireEvent.click(treeItem("Coin"));
    expect(titles()).toEqual(["Deck template", "Coin"]);
    fireEvent.doubleClick(tabs().getByRole("tab", { name: /Coin/ }));
    expect(tabs().getByRole("tab", { name: /Coin/ }).className).not.toContain("preview");
  });

  it("switches, cycles and closes tabs following the URL", async () => {
    const { titles, tabs, treeItem, router, project } = await openWorkbench();
    fireEvent.doubleClick(tabs().getByRole("tab", { name: /Обзор/ }));
    fireEvent.doubleClick(treeItem("Coin"));
    fireEvent.click(tabs().getByRole("tab", { name: /Обзор/ }));
    expect(router.state.location.pathname).toBe(`/p/${project.id}`);
    fireEvent.keyDown(window, { key: "Tab", ctrlKey: true });
    expect(router.state.location.pathname).toMatch(/\/c\//);
    fireEvent.keyDown(window, { key: "w", altKey: true });
    expect(titles()).toEqual(["Обзор"]);
    expect(router.state.location.pathname).toBe(`/p/${project.id}`);
    fireEvent.doubleClick(treeItem("Coin"));
    fireEvent.click(tabs().getByRole("tab", { name: /Обзор/ }));
    fireEvent.click(tabs().getAllByRole("button", { name: "Закрыть вкладку" })[1]!);
    expect(titles()).toEqual(["Обзор"]);
    fireEvent(
      tabs().getByRole("tab", { name: /Обзор/ }),
      new MouseEvent("auxclick", { bubbles: true, button: 1 }),
    );
    expect(titles()).toEqual([]);
  });

  it("remembers tabs per project and drops tabs of deleted components", async () => {
    const { tabs, treeItem, platform, project } = await openWorkbench();
    fireEvent.doubleClick(tabs().getByRole("tab", { name: /Обзор/ }));
    fireEvent.doubleClick(treeItem("Coin"));
    cleanup();
    useTabs.setState({ projectId: null, tabs: [] });
    project.components = project.components.filter((c) => c.name !== "Coin");
    await platform.projects.save(project);
    renderApp(`/p/${project.id}`, platform);
    const list = await screen.findByRole("tablist");
    expect(
      within(list)
        .getAllByRole("tab")
        .map((t) => t.textContent),
    ).toEqual(["Обзор×"]);
  });
});
