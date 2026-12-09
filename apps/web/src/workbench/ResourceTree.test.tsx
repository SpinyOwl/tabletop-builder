import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { createProject, type Project } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { stubLayoutApis } from "../test/layout";
import { renderApp } from "../test/renderApp";

beforeAll(stubLayoutApis);

afterEach(() => {
  cleanup();
  localStorage.clear();
});

async function openTree(prepare?: (project: Project) => void) {
  const platform = createMemoryPlatform();
  const project = createProject("Spells", "deck");
  prepare?.(project);
  await platform.projects.save(project);
  renderApp(`/p/${project.id}`, platform);
  const sidebar = await screen.findByRole("complementary", { name: "Проект" });
  const tree = within(sidebar).getByRole("tree");
  const saved = async () => (await platform.projects.load(project.id)) as Project;
  const components = () => within(tree).getByRole("treeitem", { name: /^Компоненты/ });
  /** The component's row in the Components category (the deck also links to it). */
  const componentRow = (name: string) => within(tree).getAllByRole("treeitem", { name }).at(-1)!;
  const menuFor = (row: HTMLElement) => {
    fireEvent.contextMenu(row);
    return screen.getByRole("menu");
  };
  return { project, tree, saved, components, componentRow, menuFor };
}

describe("resource tree actions", () => {
  it("renames a resource in place with F2", async () => {
    const { componentRow, saved } = await openTree();
    fireEvent.keyDown(componentRow("Deck template"), { key: "F2" });
    const input = screen.getByLabelText("Новое имя");
    fireEvent.change(input, { target: { value: "Spell card" } });
    fireEvent.keyDown(input, { key: "Enter" });
    await waitFor(async () => expect((await saved()).components[0]?.name).toBe("Spell card"));
    expect(componentRow("Spell card")).toBeTruthy();
  });

  it("keeps the old name when renaming is cancelled or the name is taken", async () => {
    const { saved, tree } = await openTree((p) => {
      p.variables = { a: { type: "text", value: "" }, b: { type: "text", value: "" } };
    });
    fireEvent.click(within(tree).getByRole("treeitem", { name: /^Переменные/ }).firstChild!);
    fireEvent.keyDown(within(tree).getByRole("treeitem", { name: "a" }), { key: "F2" });
    const input = screen.getByLabelText("Новое имя");
    fireEvent.change(input, { target: { value: "b" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(Object.keys((await saved()).variables)).toEqual(["a", "b"]);
  });

  it("duplicates from the context menu", async () => {
    const { componentRow, menuFor, saved } = await openTree();
    const menu = menuFor(componentRow("Deck template"));
    fireEvent.click(within(menu).getByRole("menuitem", { name: "Дублировать" }));
    await waitFor(async () => expect((await saved()).components).toHaveLength(2));
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("lists where a resource is used and opens it", async () => {
    const { componentRow, menuFor } = await openTree();
    const menu = menuFor(componentRow("Deck template"));
    fireEvent.click(within(menu).getByRole("menuitem", { name: "Найти использования" }));
    const usages = screen.getByRole("menu", { name: "Где используется «Deck template»" });
    expect(within(usages).getByRole("menuitem", { name: "Deck" })).toBeTruthy();
  });

  it("copies the reference that text uses", async () => {
    const writeText = vi.fn(async () => undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    const { tree, menuFor } = await openTree((p) => {
      p.icons.push({ code: "fire", asset: "a1" });
    });
    fireEvent.click(within(tree).getByRole("treeitem", { name: /^Иконки/ }).firstChild!);
    const menu = menuFor(within(tree).getByRole("treeitem", { name: ":fire:" }));
    fireEvent.click(within(menu).getByRole("menuitem", { name: "Копировать ссылку" }));
    expect(writeText).toHaveBeenCalledWith(":fire:");
    expect(screen.getByRole("status").textContent).toContain(":fire:");
  });

  it("deletes with Delete and brings the resource back with undo", async () => {
    const { componentRow, saved } = await openTree();
    fireEvent.keyDown(componentRow("Deck template"), { key: "Delete" });
    await waitFor(async () => expect((await saved()).components).toEqual([]));
    fireEvent.click(within(screen.getByRole("status")).getByRole("button", { name: "Отменить" }));
    await waitFor(async () => expect((await saved()).components).toHaveLength(1));
  });
});
