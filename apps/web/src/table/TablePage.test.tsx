import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { createProject, ensureTranslationTable, type Project } from "@ttb/core";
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

async function openTable(prepare?: (project: Project) => void, platform = createMemoryPlatform()) {
  const project = createProject("Spells", "deck");
  prepare?.(project);
  await platform.projects.save(project);
  renderApp(`/p/${project.id}/t/${project.tables[0]!.id}`, platform);
  const saved = async () => ((await platform.projects.load(project.id)) as Project).tables[0]!;
  return { project, saved };
}

describe("table page", () => {
  it("shows typed columns and every row", async () => {
    await openTable();
    const grid = await screen.findByRole("grid");
    const headers = within(grid)
      .getAllByRole("columnheader")
      .map((h) => h.textContent);
    expect(headers).toEqual(["#", "Name", "Cost", "Text", "Count"]);
    expect(within(grid).getByText("Fireball")).toBeTruthy();
    expect(within(grid).getAllByRole("row")).toHaveLength(4);
    expect(screen.getAllByTitle("Число")).toHaveLength(2);
  });

  it("marks translatable columns and untranslated cells", async () => {
    await openTable((project) => {
      project.locales = ["en", "ru"];
      const table = project.tables[0]!;
      table.columns[0]!.translatable = true;
      table.rows[0]!.cells[table.columns[0]!.id] = { ru: "Огненный шар" };
    });
    const grid = await screen.findByRole("grid");
    expect(within(grid).getByText("EN RU")).toBeTruthy();
    expect(grid.querySelectorAll(".tg-missing")).toHaveLength(1);
  });

  it("hides RU/EN while no column is translatable", async () => {
    await openTable((project) => (project.locales = ["en", "ru"]));
    await screen.findByRole("grid");
    expect(screen.queryByRole("group", { name: "Язык просмотра" })).toBeNull();
  });

  it("explains a column that shows one text in every language and fixes it", async () => {
    const { saved } = await openTable((project) => {
      project.locales = ["en", "ru"];
      project.tables[0]!.columns[2]!.translatable = true;
    });
    const grid = await screen.findByRole("grid");
    fireEvent.click(screen.getByRole("button", { name: "RU" }));
    const hint = await screen.findByRole("status");
    expect(hint.textContent).toContain("«Name»");
    expect(within(grid).getAllByText("одна для всех")).toHaveLength(1);
    expect(grid.querySelectorAll(".tg-same")).toHaveLength(3);
    fireEvent.click(within(hint).getByRole("button", { name: "Сделать переводимой" }));
    await waitFor(async () => expect((await saved()).columns[0]!.translatable).toBe(true));
    expect(screen.queryByRole("status")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "EN" })); // the shown language is app-wide
  });

  it("asks before dropping translations and adds translatable columns", async () => {
    const platform = createMemoryPlatform();
    const asked: string[] = [];
    platform.dialogs.confirm = async (text) => (asked.push(text), false);
    const { saved } = await openTable((project) => {
      project.locales = ["en", "ru"];
      const table = project.tables[0]!;
      table.columns[0]!.translatable = true;
      table.rows[0]!.cells[table.columns[0]!.id] = { en: "Fire", ru: "Огонь" };
    }, platform);
    await screen.findByRole("grid");
    fireEvent.click(screen.getByRole("button", { name: /^Name/ }));
    fireEvent.click(screen.getByRole("menuitemcheckbox", { name: "Переводится на языки" }));
    await waitFor(() => expect(asked[0]).toContain("Тексты на других языках удалятся: 1"));
    expect((await saved()).columns[0]!.translatable).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Колонка" }));
    const form = screen.getByRole("dialog", { name: "Новая колонка" });
    expect(
      within(form).getByRole<HTMLInputElement>("checkbox", { name: "Переводится на языки" })
        .checked,
    ).toBe(true);
    fireEvent.click(within(form).getByRole("button", { name: "Добавить" }));
    await waitFor(async () => expect((await saved()).columns.at(-1)!.translatable).toBe(true));
  });

  it("inserts a named column of a chosen type next to another", async () => {
    const { saved } = await openTable();
    await screen.findByRole("grid");
    fireEvent.click(screen.getByRole("button", { name: /Cost/ }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Вставить колонку слева" }));
    const form = screen.getByRole("dialog", { name: "Новая колонка" });
    fireEvent.change(within(form).getByRole("textbox", { name: "Имя колонки" }), {
      target: { value: "Rarity" },
    });
    fireEvent.click(within(form).getByRole("radio", { name: "Число" }));
    fireEvent.click(within(form).getByRole("button", { name: "Добавить" }));
    await waitFor(async () => expect((await saved()).columns[1]!.name).toBe("Rarity"));
    expect((await saved()).columns[1]!.type).toBe("number");
    expect((await saved()).columns[2]!.name).toBe("Cost");
  });
});

describe("table page view", () => {
  it("sorts and filters the tab without touching the data, then resets", async () => {
    const { saved } = await openTable();
    const grid = await screen.findByRole("grid");
    const names = () =>
      within(grid)
        .getAllByRole("row")
        .slice(1)
        .map((r) => r.textContent);
    const before = names();
    fireEvent.click(screen.getByRole("button", { name: /Cost/ }));
    fireEvent.click(screen.getByRole("menuitemcheckbox", { name: "Сортировать по убыванию" }));
    expect(names()).not.toEqual(before);
    expect(screen.getByText("по «Cost» ↓")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Name/ }));
    fireEvent.change(screen.getByRole("searchbox", { name: "Фильтр: содержит…" }), {
      target: { value: "fire" },
    });
    expect(names()).toHaveLength(1);
    expect(screen.getByText("строк: 1 из 3")).toBeTruthy();
    expect((await saved()).rows).toHaveLength(3);
    fireEvent.click(screen.getByRole("button", { name: "Сбросить вид" }));
    expect(names()).toEqual(before);
  });

  it("drags a column wider, keeps the width and freezes the first column", async () => {
    const { project } = await openTable();
    const grid = await screen.findByRole("grid");
    const handle = screen.getByRole("separator", { name: "Ширина колонки «Cost»" });
    fireEvent.pointerDown(handle, { clientX: 100, pointerId: 1 });
    fireEvent.pointerMove(handle, { clientX: 160, pointerId: 1 });
    fireEvent.pointerUp(handle, { clientX: 160, pointerId: 1 });
    const cols = () => [...grid.querySelectorAll("col")].map((c) => c.style.width);
    expect(cols()[2]).toBe("156px");
    const stored = localStorage.getItem(`ttb:table-view:${project.tables[0]!.id}`)!;
    expect(JSON.parse(stored).widths).toEqual({ [project.tables[0]!.columns[1]!.id]: 156 });
    fireEvent.click(screen.getByRole("button", { name: /Name/ }));
    fireEvent.click(screen.getByRole("menuitemcheckbox", { name: "Закрепить первую колонку" }));
    expect(grid.classList.contains("tg-frozen")).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: /Cost/ }));
    expect(screen.queryByRole("menuitemcheckbox", { name: "Закрепить первую колонку" })).toBeNull();
  });

  it("finds rows by their text and links the decks that use the table", async () => {
    await openTable();
    const grid = await screen.findByRole("grid");
    fireEvent.change(screen.getByRole("searchbox", { name: "Найти в таблице" }), {
      target: { value: "fire" },
    });
    expect(
      within(grid)
        .getAllByRole("rowheader")
        .map((h) => h.textContent),
    ).toEqual(["1"]);
    expect(screen.getByTitle("Колоды из этой таблицы").textContent).toBe("Deck");
  });

  it("picks the row named in ?row=", async () => {
    const platform = createMemoryPlatform();
    const project = createProject("Spells", "deck");
    await platform.projects.save(project);
    const table = project.tables[0]!;
    const row = table.rows[1]!;
    renderApp(`/p/${project.id}/t/${table.id}?row=${row.id}`, platform);
    const grid = await screen.findByRole("grid");
    await waitFor(() => {
      const picked = grid.querySelectorAll('tr[aria-selected="true"]');
      expect(picked).toHaveLength(1);
      expect(picked[0]!.textContent).toContain(String(row.cells[table.columns[0]!.id]));
    });
  });
});

describe("table page editing", () => {
  it("edits cells with the keyboard and undoes", async () => {
    const { saved } = await openTable();
    const grid = await screen.findByRole("grid");
    fireEvent.mouseDown(within(grid).getByText("Fireball"));
    fireEvent.keyDown(grid, { key: "ArrowRight" });
    fireEvent.keyDown(grid, { key: "7" });
    const input = within(grid).getByRole("textbox");
    expect(input).toHaveProperty("value", "7");
    fireEvent.keyDown(input, { key: "Enter" });
    await waitFor(async () =>
      expect((await saved()).rows[0]!.cells[(await saved()).columns[1]!.id]).toBe(7),
    );
    expect(within(grid).getAllByRole("gridcell", { selected: true })[0]!.textContent).toBe("2");
    fireEvent.keyDown(grid, { key: "z", ctrlKey: true });
    await waitFor(() =>
      expect(within(grid).getAllByRole("row")[1]!.textContent).toContain("Fireball3"),
    );
  });

  it("adds rows and columns and changes a column from its menu", async () => {
    const platform = createMemoryPlatform();
    platform.dialogs.confirm = async () => true;
    const { saved } = await openTable(undefined, platform);
    fireEvent.click(await screen.findByRole("button", { name: "Строка" }));
    fireEvent.click(screen.getByRole("button", { name: "Колонка" }));
    fireEvent.click(
      within(screen.getByRole("dialog", { name: "Новая колонка" })).getByRole("button", {
        name: "Добавить",
      }),
    );
    await waitFor(async () => expect((await saved()).rows).toHaveLength(4));
    expect((await saved()).columns.at(-1)!.name).toBe("Колонка");
    fireEvent.click(screen.getByRole("button", { name: /Cost/ }));
    fireEvent.click(screen.getByRole("menuitemcheckbox", { name: "Текст" }));
    await waitFor(async () => expect((await saved()).columns[1]!.type).toBe("text"));
    fireEvent.click(screen.getByRole("button", { name: /Cost/ }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Переименовать" }));
    const name = screen.getByRole("textbox", { name: "Имя колонки" });
    fireEvent.change(name, { target: { value: "Mana" } });
    fireEvent.keyDown(name, { key: "Enter" });
    await waitFor(async () => expect((await saved()).columns[1]!.name).toBe("Mana"));
    fireEvent.click(screen.getByRole("button", { name: /Mana/ }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Удалить колонку" }));
    await waitFor(async () => expect((await saved()).columns).toHaveLength(4));
  });

  it("deletes picked rows to the trash and restores them", async () => {
    const platform = createMemoryPlatform();
    platform.dialogs.confirm = async () => true;
    const { saved } = await openTable(undefined, platform);
    const grid = await screen.findByRole("grid");
    const numbers = within(grid).getAllByRole("rowheader");
    fireEvent.click(numbers[0]!);
    // Shift+mouse down must not start a page text selection.
    expect(fireEvent.mouseDown(numbers[1]!, { shiftKey: true })).toBe(false);
    fireEvent.click(numbers[1]!, { shiftKey: true });
    fireEvent.click(screen.getByRole("button", { name: "Удалить строки: 2" }));
    await waitFor(async () => expect((await saved()).trash).toHaveLength(2));
    fireEvent.click(screen.getByRole("button", { name: "Корзина: 2" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Heal" }));
    await waitFor(async () => expect((await saved()).rows).toHaveLength(2));
    fireEvent.click(screen.getByRole("button", { name: "Корзина: 1" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Очистить корзину" }));
    await waitFor(async () => expect((await saved()).trash).toHaveLength(0));
  });

  it("pastes a block and fills down", async () => {
    const { saved } = await openTable();
    const grid = await screen.findByRole("grid");
    fireEvent.mouseDown(within(grid).getByText("Heal"));
    fireEvent.paste(grid, { clipboardData: { getData: () => "Bolt\t9\nNova\t8" } });
    await waitFor(async () =>
      expect((await saved()).rows.map((r) => Object.values(r.cells)[0])).toEqual([
        "Fireball",
        "Bolt",
        "Nova",
      ]),
    );
    fireEvent.keyDown(grid, { key: "ArrowDown" });
    fireEvent.keyDown(grid, { key: "d", ctrlKey: true });
    await waitFor(async () =>
      expect(Object.values((await saved()).rows[2]!.cells)[0]).toBe("Bolt"),
    );
  });
});

describe("table page languages", () => {
  it("switches the language and filters untranslated rows", async () => {
    await openTable((project) => {
      project.locales = ["en", "ru"];
      const table = project.tables[0]!;
      const name = table.columns[0]!;
      name.translatable = true;
      table.rows.forEach(
        (r, i) => (r.cells[name.id] = i === 0 ? { en: "Fire", ru: "Огонь" } : { en: "Heal" }),
      );
    });
    const grid = await screen.findByRole("grid");
    expect(screen.queryByRole("button", { name: /Без перевода/ })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "RU" }));
    expect(within(grid).getByText("Огонь")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Без перевода: 2" }));
    const numbers = within(grid)
      .getAllByRole("rowheader")
      .map((h) => h.textContent);
    expect(numbers).toEqual(["2", "3"]);
  });

  it("keeps the translations table's columns: no new columns, only renaming", async () => {
    await openTable((project) => {
      const translations = ensureTranslationTable(project, "Переводы");
      project.tables.unshift(project.tables.pop()!);
      translations.rows.push({ id: "r_title", cells: { [translations.key!]: "title" } });
    });
    await screen.findByRole("grid");
    expect(screen.getByRole("button", { name: "Строка" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Колонка" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Text/ }));
    expect(screen.getByRole("menuitem", { name: "Переименовать" })).toBeTruthy();
    expect(screen.queryByRole("menuitem", { name: "Удалить колонку" })).toBeNull();
    expect(screen.queryByRole("menuitemcheckbox", { name: "Переводится на языки" })).toBeNull();
  });

  it("says when the table is gone", async () => {
    const platform = createMemoryPlatform();
    const project = createProject("Spells");
    await platform.projects.save(project);
    renderApp(`/p/${project.id}/t/missing`, platform);
    expect(await screen.findByText(/Таблица не найдена/)).toBeTruthy();
  });
});
