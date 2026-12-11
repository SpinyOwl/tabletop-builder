import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { createProject } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { stubLayoutApis } from "../test/layout";
import { renderApp } from "../test/renderApp";

beforeAll(stubLayoutApis);

afterEach(() => {
  cleanup();
  localStorage.clear();
});

async function openWorkbench() {
  const platform = createMemoryPlatform();
  const project = createProject("Spells", "deck");
  await platform.projects.save(project);
  const app = renderApp(`/p/${project.id}`, platform);
  const sidebar = await screen.findByRole("complementary", { name: "Проект" });
  return { ...app, project, sidebar };
}

describe("workbench", () => {
  it("frames the project with a path, a sidebar and a status bar", async () => {
    const { sidebar } = await openWorkbench();
    const path = screen.getByRole("navigation", { name: "Путь" });
    expect(within(path).getByRole("link", { name: "Проекты" })).toHaveProperty("pathname", "/");
    expect(within(path).getByText("Spells")).toBeTruthy();
    expect(within(sidebar).getByRole("button", { name: "Добавить" })).toBeTruthy();
  });

  it("shows the project as its folder of files and opens a file's resource", async () => {
    const { sidebar, router, project } = await openWorkbench();
    const views = screen.getByRole("navigation", { name: "Виды" });
    fireEvent.click(within(views).getByRole("button", { name: "Файлы" }));
    const files = within(sidebar).getByRole("tree", { name: "Файлы" });
    const row = (name: string) => within(files).getByRole("treeitem", { name });
    expect(row("project.json")).toBeTruthy();
    fireEvent.click(row("templates"));
    fireEvent.click(row(`${project.templates[0]!.name}.json`));
    expect(router.state.location.pathname).toMatch(/\/c\/c_/);
    expect(row(`${project.templates[0]!.name}.json`).getAttribute("aria-selected")).toBe("true");
    fireEvent.click(within(views).getByRole("button", { name: "Проект" }));
    expect(within(sidebar).getByRole("tree", { name: "Проект" })).toBeTruthy();
  });

  it("opens resources from the project tree and marks the open one", async () => {
    const { sidebar, router, project } = await openWorkbench();
    const tree = within(sidebar).getByRole("tree", { name: "Проект" });
    const row = (name: string | RegExp) => within(tree).getByRole("treeitem", { name });
    expect(row(/^Шаблоны/).getAttribute("aria-expanded")).toBe("true");
    fireEvent.click(row(/^Шаблоны/));
    expect(row(/^Шаблоны/).getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(row(/^Шаблоны/));
    const items = within(tree).getAllByRole("treeitem", { name: "Deck template" });
    fireEvent.click(items.at(-1)!);
    expect(router.state.location.pathname).toMatch(/\/c\/c_/);
    expect(await screen.findByRole("button", { name: "Отменить" })).toBeTruthy();
    expect(items.at(-1)!.getAttribute("aria-selected")).toBe("true");
    fireEvent.click(within(sidebar).getByRole("button", { name: "Действия с проектом" }));
    fireEvent.click(within(sidebar).getByRole("menuitem", { name: "Обзор проекта" }));
    expect(router.state.location.pathname).toBe(`/p/${project.id}`);
  });

  it("adds a deck over an existing template from the tree header and opens it", async () => {
    const { sidebar, router, project } = await openWorkbench();
    fireEvent.click(within(sidebar).getByRole("button", { name: "Добавить" }));
    fireEvent.click(within(sidebar).getByRole("menuitem", { name: "Колода…" }));
    const dialog = screen.getByRole("dialog", { name: "Новая колода" });
    const template = project.templates[0]!;
    fireEvent.change(within(dialog).getByLabelText("Шаблон"), { target: { value: template.id } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Создать" }));
    await waitFor(() => expect(router.state.location.pathname).toMatch(/\/d\/d_/));
    const tree = within(sidebar).getByRole("tree", { name: "Проект" });
    expect(await within(tree).findAllByRole("treeitem", { name: /^Колода 2/ })).not.toHaveLength(0);
    expect(within(tree).queryAllByRole("treeitem", { name: /Колода 2»/ })).toHaveLength(0);
  });

  it("adds an empty table from the tree header and opens it", async () => {
    const { sidebar, router } = await openWorkbench();
    fireEvent.click(within(sidebar).getByRole("button", { name: "Добавить" }));
    fireEvent.click(within(sidebar).getByRole("menuitem", { name: "Пустая таблица" }));
    await waitFor(() => expect(router.state.location.pathname).toMatch(/\/t\/t_/));
    expect(await screen.findByRole("columnheader", { name: /Название/ })).toBeTruthy();
  });

  it("adds an HTML card and opens its markup, and adds a stylesheet", async () => {
    const { sidebar, router } = await openWorkbench();
    const add = (name: string) => {
      fireEvent.click(within(sidebar).getByRole("button", { name: "Добавить" }));
      fireEvent.click(within(sidebar).getByRole("menuitem", { name }));
    };
    add("HTML-карта");
    expect(router.state.location.pathname).toMatch(/\/m\/mk_/);
    expect(await screen.findByLabelText("Исходный код: HTML-карта")).toBeTruthy();
    const tree = within(sidebar).getByRole("tree", { name: "Проект" });
    expect(within(tree).getAllByRole("treeitem", { name: "HTML-карта" })).not.toHaveLength(0);
    add("Стили CSS");
    expect(router.state.location.pathname).toMatch(/\/s\/css_/);
    expect(await screen.findByLabelText("Исходный код: Стили")).toBeTruthy();
  });

  it("opens a resource category's tab from the tree", async () => {
    const { sidebar, router, project } = await openWorkbench();
    const icons = within(sidebar).getByRole("treeitem", { name: /^Иконки/ });
    fireEvent.click(icons);
    expect(router.state.location.pathname).toBe(`/p/${project.id}/resources/icons`);
    expect(await screen.findByRole("heading", { name: "Иконки" })).toBeTruthy();
    expect(icons.getAttribute("aria-selected")).toBe("true");
    expect(screen.getByRole("tab", { name: /^Иконки/ })).toBeTruthy();
  });

  it("expands sections with the keyboard and remembers them", async () => {
    const { sidebar, platform, project } = await openWorkbench();
    const tree = within(sidebar).getByRole("tree");
    const variables = within(tree).getByRole("treeitem", { name: /^Переменные/ });
    expect(variables.getAttribute("aria-expanded")).toBeNull();
    const decks = within(tree).getByRole("treeitem", { name: /^Сборка/ });
    fireEvent.keyDown(decks, { key: "ArrowLeft" });
    expect(decks.getAttribute("aria-expanded")).toBe("false");
    cleanup();
    renderApp(`/p/${project.id}`, platform);
    const decksAgain = await screen.findByRole("treeitem", { name: /^Сборка/ });
    expect(decksAgain.getAttribute("aria-expanded")).toBe("false");
    fireEvent.keyDown(decksAgain, { key: "ArrowRight" });
    fireEvent.keyDown(decksAgain, { key: "ArrowRight" });
    expect(document.activeElement?.getAttribute("aria-level")).toBe("2");
  });

  it("puts the open editor's layers under the tree and its properties on the right", async () => {
    const { sidebar } = await openWorkbench();
    const properties = screen.getByRole("complementary", { name: "Свойства" });
    // On the overview both frame panels are there: the project's properties, no structure.
    expect(within(properties).getByRole("button", { name: "Проект" })).toBeTruthy();
    const structure = within(sidebar).getByRole("region", { name: "Структура" });
    expect(within(structure).getByText("У этой вкладки нет структуры")).toBeTruthy();
    fireEvent.click(within(sidebar).getAllByRole("treeitem", { name: "Deck template" }).at(-1)!);
    expect(await within(structure).findByRole("tree", { name: "Элементы" })).toBeTruthy();
    expect(within(properties).getByRole("heading", { name: /Шаблон|Карта/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Отменить" })).toHaveProperty("disabled", true);
  });

  it("reports an unknown project", async () => {
    renderApp("/p/p_missing");
    expect(await screen.findByText("Проект не найден.")).toBeTruthy();
  });
});
