import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { createProject, type Project } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { stubLayoutApis } from "../test/layout";
import { renderApp } from "../test/renderApp";
import { sideRoot } from "./commands";
import { useEditor } from "./editorStore";
import { insertFromToolbar } from "../test/insertMenu";

beforeAll(stubLayoutApis);

afterEach(() => {
  cleanup();
  useEditor.getState().reset();
});

async function openEditor() {
  const platform = createMemoryPlatform();
  const project = createProject("Spells", "deck");
  await platform.projects.save(project);
  renderApp(`/p/${project.id}/c/${project.templates[0]!.id}`, platform);
  await screen.findByRole("button", { name: "Отменить" });
  const layers = async () => {
    const saved = (await platform.projects.load(project.id)) as Project;
    return sideRoot(saved.templates[0]!, "face")!.children;
  };
  const layerCount = async () => (await layers()).length;
  return { layers, layerCount, initial: sideRoot(project.templates[0]!, "face")!.children.length };
}

const key = (k: string, init: KeyboardEventInit = {}) =>
  fireEvent.keyDown(window, { key: k, ...init });

describe("editor tools", () => {
  it("offers the map brush and cell eraser once the template has a grid", async () => {
    await openEditor();
    expect(screen.queryByRole("button", { name: "Кисть местности" })).toBeNull();
    insertFromToolbar("Сетка");
    insertFromToolbar("Ластик клеток");
    expect(useEditor.getState().tool).toBe("cellEraser");
    key("b");
    expect(useEditor.getState().tool).toBe("brush");
  });

  it("shows every way to add an element in captioned groups", async () => {
    await openEditor();
    const bar = screen.getByRole("toolbar", { name: "Инструменты" });
    expect(bar.parentElement!.className).toBe("etool");
    const groups = within(bar).getAllByRole("group");
    expect(groups.map((g) => g.getAttribute("aria-label"))).toEqual([
      "Холст",
      "Фигуры",
      "Надписи",
      "Медиа",
      "Раскладка",
      "Взаимодействия",
    ]);
    const names = (group: string) =>
      within(within(bar).getByRole("group", { name: group }))
        .getAllByRole("button")
        .map((b) => b.getAttribute("aria-label"));
    expect(names("Фигуры")).toEqual(["Прямоугольник", "Эллипс", "Контур формы", "Шестерня"]);
    expect(names("Надписи")).toEqual(["Текст", "Текст по дуге"]);
    expect(names("Раскладка")).toEqual([
      "Сетка",
      "Дорожка",
      "Повтор",
      "Линия сгиба",
      "Линия реза",
      "Вырез",
    ]);
    expect(names("Взаимодействия")).toEqual(["Диск", "Ползунок", "Окно"]);
    expect(within(bar.parentElement!).getByRole("group", { name: "Сторона" })).toBeTruthy();
  });

  it("picks tools from the palette and by key", async () => {
    await openEditor();
    fireEvent.click(screen.getByRole("button", { name: "Прямоугольник" }));
    expect(useEditor.getState().tool).toBe("rect");
    key("Escape");
    expect(useEditor.getState().tool).toBe("select");
    key("e");
    expect(useEditor.getState().tool).toBe("ellipse");
  });

  it("inserts ready-made nodes and selects them", async () => {
    const { layerCount, initial } = await openEditor();
    insertFromToolbar("Шестерня");
    expect(useEditor.getState().selection).toHaveLength(1);
    await waitFor(async () => expect(await layerCount()).toBe(initial + 1));
  });

  it("inserts text laid on a guide arc", async () => {
    const { layers, layerCount, initial } = await openEditor();
    insertFromToolbar("Текст по дуге");
    expect(useEditor.getState().selection).toHaveLength(2);
    await waitFor(async () => expect(await layerCount()).toBe(initial + 2));
    const arc = (await layers()).find((n) => n.type === "path")!;
    const label = (await layers()).find((n) => n.type === "text" && n.onPath === arc.id);
    expect(label?.name).toBe("Текст по дуге");
  });

  it("runs selection and history shortcuts", async () => {
    const { layerCount, initial } = await openEditor();
    key("a", { ctrlKey: true });
    const selected = useEditor.getState().selection.length;
    expect(selected).toBe(initial);
    key("d", { ctrlKey: true });
    await waitFor(async () => expect(await layerCount()).toBe(initial * 2));
    key("g", { ctrlKey: true });
    expect(useEditor.getState().selection).toHaveLength(1);
    key("z", { ctrlKey: true });
    key("z", { ctrlKey: true, shiftKey: true });
    key("y", { ctrlKey: true });
    key("ArrowRight", { shiftKey: true });
    key("Delete");
    expect(useEditor.getState().selection).toEqual([]);
    key("0", { ctrlKey: true });
  });
});
