import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import {
  createTemplate,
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
  const templates = () => within(tree).getByRole("treeitem", { name: /^Шаблоны/ });
  /** The template's row in the Templates category (the deck also links to it). */
  const templateRow = (name: string) => within(tree).getAllByRole("treeitem", { name }).at(-1)!;
  const menuFor = (row: HTMLElement) => {
    fireEvent.contextMenu(row);
    return screen.getByRole("menu");
  };
  return { project, tree, saved, templates, templateRow, menuFor };
}

describe("resource tree actions", () => {
  it("renames a resource in place with F2", async () => {
    const { templateRow, saved } = await openTree();
    fireEvent.keyDown(templateRow("Deck template"), { key: "F2" });
    const input = screen.getByLabelText("Новое имя");
    fireEvent.change(input, { target: { value: "Spell card" } });
    fireEvent.keyDown(input, { key: "Enter" });
    await waitFor(async () => expect((await saved()).templates[0]?.name).toBe("Spell card"));
    expect(templateRow("Spell card")).toBeTruthy();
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
    const { templateRow, menuFor, saved } = await openTree();
    const menu = menuFor(templateRow("Deck template"));
    fireEvent.click(within(menu).getByRole("menuitem", { name: "Дублировать" }));
    await waitFor(async () => expect((await saved()).templates).toHaveLength(2));
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("creates a variant from the context menu, opens it and nests it under its base", async () => {
    const { templateRow, menuFor, saved, project, tree } = await openTree();
    const base = project.templates[0]!;
    const menu = menuFor(templateRow(base.name));
    fireEvent.click(within(menu).getByRole("menuitem", { name: "Создать вариант" }));
    await waitFor(async () => expect((await saved()).templates).toHaveLength(2));
    const variant = (await saved()).templates[1]!;
    expect(variant).toMatchObject({ name: `${base.name} — вариант`, extends: base.id });
    expect(await screen.findByRole("button", { name: "Отменить" })).toBeTruthy();
    const row = templateRow(base.name);
    if (row.getAttribute("aria-expanded") === "false") fireEvent.click(row.firstChild!);
    expect(within(tree).getByRole("treeitem", { name: variant.name })).toBeTruthy();
  });

  it("lists where a resource is used and opens it", async () => {
    const { templateRow, menuFor } = await openTree();
    const menu = menuFor(templateRow("Deck template"));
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
    const { templateRow, saved } = await openTree();
    fireEvent.keyDown(templateRow("Deck template"), { key: "Delete" });
    await waitFor(async () => expect((await saved()).templates).toEqual([]));
    fireEvent.click(within(screen.getByRole("status")).getByRole("button", { name: "Отменить" }));
    await waitFor(async () => expect((await saved()).templates).toHaveLength(1));
  });

  it("adds a folder from a category's menu and names it in place", async () => {
    const { templates, menuFor, saved } = await openTree();
    fireEvent.click(within(menuFor(templates())).getByRole("menuitem", { name: "Новая папка" }));
    const input = await screen.findByLabelText("Новое имя");
    expect(input).toHaveProperty("value", "Новая папка");
    fireEvent.change(input, { target: { value: "Cards" } });
    fireEvent.keyDown(input, { key: "Enter" });
    await waitFor(async () =>
      expect((await saved()).folders).toMatchObject([{ category: "templates", name: "Cards" }]),
    );
  });

  it("drags a resource into a folder and back to the category", async () => {
    let folderId = "";
    const { tree, templateRow, templates, saved } = await openTree((p) => {
      folderId = createFolder(p, "templates", "Cards").id;
    });
    const dataTransfer = { setData: () => undefined, effectAllowed: "" };
    const drag = (from: HTMLElement, to: HTMLElement) => {
      fireEvent.dragStart(from, { dataTransfer });
      fireEvent.dragOver(to, { dataTransfer });
      expect(to.className).toContain("drop-target");
      fireEvent.drop(to, { dataTransfer });
    };
    drag(templateRow("Deck template"), within(tree).getByRole("treeitem", { name: "Cards" }));
    await waitFor(async () => expect((await saved()).templates[0]?.folder).toBe(folderId));
    drag(templateRow("Deck template"), templates());
    await waitFor(async () => expect((await saved()).templates[0]?.folder).toBeUndefined());
  });

  it("does not drop a resource into another category", async () => {
    const { tree, templateRow } = await openTree();
    const decks = within(tree).getByRole("treeitem", { name: /^Сборка/ });
    fireEvent.dragStart(templateRow("Deck template"), {
      dataTransfer: { setData: () => undefined },
    });
    fireEvent.dragOver(decks);
    expect(decks.className).not.toContain("drop-target");
  });

  it("deletes a folder and keeps what it held", async () => {
    const { tree, templateRow, saved } = await openTree((p) => {
      const folder = createFolder(p, "templates", "Cards");
      moveToFolder(p, { kind: "template", id: p.templates[0]!.id }, folder.id);
    });
    fireEvent.click(within(tree).getByRole("treeitem", { name: "Cards" }).firstChild!);
    expect(templateRow("Deck template")).toBeTruthy();
    fireEvent.keyDown(within(tree).getByRole("treeitem", { name: "Cards" }), { key: "Delete" });
    await waitFor(async () => expect((await saved()).folders).toEqual([]));
    expect((await saved()).templates).toHaveLength(1);
  });
});

describe("token sets in the tree", () => {
  it("makes a token set from a table's menu and marks it with its tokens' outline", async () => {
    const { menuFor, saved, project, tree } = await openTree();
    const table = project.tables[0]!;
    const tableRow = within(tree).getAllByRole("treeitem", { name: table.name })[0]!;
    fireEvent.click(
      within(menuFor(tableRow)).getByRole("menuitem", { name: "Набор жетонов из таблицы" }),
    );
    await waitFor(async () => expect((await saved()).decks).toHaveLength(2));
    const p = await saved();
    const deck = p.decks[1]!;
    expect(deck).toMatchObject({ name: `Жетоны: ${table.name}`, table: table.id });
    expect(p.templates.find((c) => c.id === deck.template)?.shape).toEqual({ kind: "ellipse" });
    const row = within(tree).getAllByRole("treeitem", { name: deck.name })[0]!;
    expect(row.querySelector(".lucide-circle")).toBeTruthy();
  });
});

describe("templates in the tree", () => {
  it("shows a template's outline as its icon, feature badges and size", async () => {
    const { templateRow } = await openTree((p) => {
      p.templates.push(
        createTemplate("token", { name: "Coin", shape: { kind: "ellipse" } }),
        createTemplate("card", { name: "Wide", width: 88, height: 63 }),
        createTemplate("token", {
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
      const row = templateRow(name);
      expect(row.querySelector(`.tree-icon .lucide-${icon}`)).toBeTruthy();
      expect(row.querySelector(".tree-size")?.textContent).toBe(size);
      const shown = [...row.querySelectorAll<HTMLElement>(".tree-badge")].map(
        (b) => b.dataset.feature,
      );
      expect(shown).toEqual(badges);
    }
    expect(templateRow("Figure").querySelector(".tree-icon")?.getAttribute("title")).toBe(
      "25 × 126 мм · сгиб",
    );
  });

  it("names a deck's template by its role, without badges or size", async () => {
    const { tree, project } = await openTree();
    fireEvent.click(
      within(tree).getAllByRole("treeitem", { name: project.decks[0]!.name }).at(-1)!.firstChild!,
    );
    const link = within(tree)
      .getAllByRole("treeitem", { name: /^Deck template/ })
      .at(-1)!;
    expect(link.querySelector(".tree-role")?.textContent).toBe("шаблон");
    expect(link.querySelector(".tree-size")).toBeNull();
  });
});

describe("tree sections", () => {
  it("splits the tree into templates, data, build and print with counts", async () => {
    const { tree } = await openTree();
    const sections = within(tree)
      .getAllByRole("treeitem")
      .filter((row) => row.getAttribute("aria-level") === "1")
      .map((row) => row.querySelector(".tree-label")?.textContent);
    expect(sections).toEqual(["Шаблоны", "Данные", "Сборка", "Печать"]);
    const data = within(tree).getByRole("treeitem", { name: /^Данные/ });
    expect(data.querySelector(".tree-count")?.textContent).toBe("1");
  });

  it("adds a print profile from the Print section's own menu", async () => {
    const { tree, saved } = await openTree();
    const print = within(tree).getByRole("treeitem", { name: /^Печать/ });
    fireEvent.click(within(print).getByRole("button", { name: "Добавить: Печать" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Профиль печати" }));
    await waitFor(async () => expect((await saved()).printProfiles).toHaveLength(2));
    expect(print.getAttribute("aria-expanded")).toBe("true");
  });
});

describe("uploads in the tree", () => {
  it("uploads pictures and fonts from the menu of «Images and fonts»", async () => {
    const platform = createMemoryPlatform();
    const project = createProject("Spells", "deck");
    await platform.projects.save(project);
    renderApp(`/p/${project.id}`, platform);
    const tree = within(await screen.findByRole("complementary", { name: "Проект" })).getByRole(
      "tree",
    );
    const assets = within(tree).getByRole("treeitem", { name: /^Картинки и шрифты/ });
    platform.files.pick = async ({ accept }) =>
      accept.includes(".ttf")
        ? [{ name: "Lora-BoldItalic.woff2", type: "", data: new Uint8Array([1, 2]) }]
        : [{ name: "logo.svg", type: "image/svg+xml", data: new Uint8Array([3]) }];
    fireEvent.contextMenu(assets);
    fireEvent.click(screen.getByRole("menuitem", { name: "Загрузить картинки…" }));
    await within(tree).findByRole("treeitem", { name: "logo.svg" });
    fireEvent.contextMenu(assets);
    fireEvent.click(screen.getByRole("menuitem", { name: "Загрузить шрифты…" }));
    await within(tree).findByRole("treeitem", { name: "Lora-BoldItalic.woff2" });
    const saved = async () => (await platform.projects.load(project.id)) as Project;
    await waitFor(async () =>
      expect((await saved()).fonts).toMatchObject([
        { family: "Lora", weight: 700, style: "italic", source: "upload" },
      ]),
    );
    expect((await saved()).assets.map((a) => [a.name, a.kind, a.mime])).toEqual([
      ["logo.svg", "image", "image/svg+xml"],
      ["Lora-BoldItalic.woff2", "font", "font/woff2"],
    ]);
  });
});
