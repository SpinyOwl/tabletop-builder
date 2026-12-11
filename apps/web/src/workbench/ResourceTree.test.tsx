import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import {
  createComponent,
  createGroup,
  createNode,
  createFolder,
  createProject,
  moveToFolder,
  type Project,
} from "@ttb/core";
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

  it("creates a variant from the context menu, opens it and nests it under its base", async () => {
    const { componentRow, menuFor, saved, project, tree } = await openTree();
    const base = project.components[0]!;
    const menu = menuFor(componentRow(base.name));
    fireEvent.click(within(menu).getByRole("menuitem", { name: "Создать вариант" }));
    await waitFor(async () => expect((await saved()).components).toHaveLength(2));
    const variant = (await saved()).components[1]!;
    expect(variant).toMatchObject({ name: `${base.name} — вариант`, extends: base.id });
    expect(await screen.findByRole("button", { name: "Отменить" })).toBeTruthy();
    const row = componentRow(base.name);
    if (row.getAttribute("aria-expanded") === "false") fireEvent.click(row.firstChild!);
    expect(within(tree).getByRole("treeitem", { name: variant.name })).toBeTruthy();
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

  it("adds a folder from a category's menu and names it in place", async () => {
    const { components, menuFor, saved } = await openTree();
    fireEvent.click(within(menuFor(components())).getByRole("menuitem", { name: "Новая папка" }));
    const input = await screen.findByLabelText("Новое имя");
    expect(input).toHaveProperty("value", "Новая папка");
    fireEvent.change(input, { target: { value: "Cards" } });
    fireEvent.keyDown(input, { key: "Enter" });
    await waitFor(async () =>
      expect((await saved()).folders).toMatchObject([{ category: "components", name: "Cards" }]),
    );
  });

  it("drags a resource into a folder and back to the category", async () => {
    let folderId = "";
    const { tree, componentRow, components, saved } = await openTree((p) => {
      folderId = createFolder(p, "components", "Cards").id;
    });
    const dataTransfer = { setData: () => undefined, effectAllowed: "" };
    const drag = (from: HTMLElement, to: HTMLElement) => {
      fireEvent.dragStart(from, { dataTransfer });
      fireEvent.dragOver(to, { dataTransfer });
      expect(to.className).toContain("drop-target");
      fireEvent.drop(to, { dataTransfer });
    };
    drag(componentRow("Deck template"), within(tree).getByRole("treeitem", { name: "Cards" }));
    await waitFor(async () => expect((await saved()).components[0]?.folder).toBe(folderId));
    drag(componentRow("Deck template"), components());
    await waitFor(async () => expect((await saved()).components[0]?.folder).toBeUndefined());
  });

  it("does not drop a resource into another category", async () => {
    const { tree, componentRow } = await openTree();
    const decks = within(tree).getByRole("treeitem", { name: /^Колоды/ });
    fireEvent.dragStart(componentRow("Deck template"), {
      dataTransfer: { setData: () => undefined },
    });
    fireEvent.dragOver(decks);
    expect(decks.className).not.toContain("drop-target");
  });

  it("deletes a folder and keeps what it held", async () => {
    const { tree, componentRow, saved } = await openTree((p) => {
      const folder = createFolder(p, "components", "Cards");
      moveToFolder(p, { kind: "component", id: p.components[0]!.id }, folder.id);
    });
    fireEvent.click(within(tree).getByRole("treeitem", { name: "Cards" }).firstChild!);
    expect(componentRow("Deck template")).toBeTruthy();
    fireEvent.keyDown(within(tree).getByRole("treeitem", { name: "Cards" }), { key: "Delete" });
    await waitFor(async () => expect((await saved()).folders).toEqual([]));
    expect((await saved()).components).toHaveLength(1);
  });
});

describe("token sets in the tree", () => {
  it("makes a token set from a table's menu and marks it with its tokens' outline", async () => {
    const { menuFor, saved, project, tree } = await openTree();
    const table = project.tables[0]!;
    const tables = within(tree).getByRole("treeitem", { name: /^Таблицы/ });
    if (tables.getAttribute("aria-expanded") === "false") fireEvent.click(tables.firstChild!);
    const tableRow = within(tree).getAllByRole("treeitem", { name: table.name }).at(-1)!;
    fireEvent.click(
      within(menuFor(tableRow)).getByRole("menuitem", { name: "Набор жетонов из таблицы" }),
    );
    await waitFor(async () => expect((await saved()).decks).toHaveLength(2));
    const p = await saved();
    const deck = p.decks[1]!;
    expect(deck).toMatchObject({ name: `Жетоны: ${table.name}`, table: table.id });
    expect(p.components.find((c) => c.id === deck.template)?.shape).toEqual({ kind: "ellipse" });
    const row = within(tree).getAllByRole("treeitem", { name: deck.name })[0]!;
    expect(row.querySelector(".lucide-circle")).toBeTruthy();
  });
});

describe("templates in the tree", () => {
  it("shows a template's outline as its icon, feature badges and size", async () => {
    const { componentRow } = await openTree((p) => {
      p.components.push(
        createComponent("token", { name: "Coin", shape: { kind: "ellipse" } }),
        createComponent("card", { name: "Wide", width: 88, height: 63 }),
        createComponent("token", {
          name: "Figure",
          width: 25,
          height: 126,
          face: createGroup([createNode({ type: "dieline", d: "M0 0H9", kind: "fold" })]),
        }),
      );
    });
    const rows = [
      ["Deck template", "rectangle-vertical", "63×88", []],
      ["Coin", "circle", "25×25", []],
      ["Wide", "rectangle-horizontal", "88×63", []],
      ["Figure", "rectangle-vertical", "25×126", ["fold"]],
    ] as const;
    for (const [name, icon, size, badges] of rows) {
      const row = componentRow(name);
      expect(row.querySelector(`.tree-icon .lucide-${icon}`)).toBeTruthy();
      expect(row.querySelector(".tree-size")?.textContent).toBe(size);
      const shown = [...row.querySelectorAll<HTMLElement>(".tree-badge")].map(
        (b) => b.dataset.feature,
      );
      expect(shown).toEqual(badges);
    }
    expect(componentRow("Figure").querySelector(".tree-icon")?.getAttribute("title")).toBe(
      "25 × 126 мм · сгиб",
    );
  });

  it("names a deck's template by its role, without badges or size", async () => {
    const { tree, project } = await openTree();
    fireEvent.click(
      within(tree).getByRole("treeitem", { name: project.decks[0]!.name }).firstChild!,
    );
    const link = within(tree).getAllByRole("treeitem", { name: /^Deck template/ })[0]!;
    expect(link.querySelector(".tree-role")?.textContent).toBe("шаблон");
    expect(link.querySelector(".tree-size")).toBeNull();
  });
});
