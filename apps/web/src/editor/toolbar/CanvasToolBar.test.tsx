import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { createNode, createProject, type Project } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { stubLayoutApis } from "../../test/layout";
import { renderApp } from "../../test/renderApp";
import { sideRoot } from "../commands";
import { useEditor } from "../editorStore";
import { footprint } from "./BrushControls";

beforeAll(stubLayoutApis);

afterEach(() => {
  cleanup();
  useEditor.getState().reset();
  localStorage.clear();
});

async function openMap(terrains: Project["terrains"]) {
  const platform = createMemoryPlatform();
  const project = createProject("Map", "deck");
  project.terrains = terrains;
  const grid = createNode({
    type: "grid",
    kind: "hex",
    name: "Карта",
    cols: 3,
    rows: 3,
    cell: 10,
    cells: { "0,0": { terrain: "forest" }, "1,0": { terrain: "forest" } },
  });
  sideRoot(project.components[0]!, "face")!.children.push(grid);
  await platform.projects.save(project);
  renderApp(`/p/${project.id}/c/${project.components[0]!.id}`, platform);
  await screen.findByRole("tree", { name: "Элементы" });
  const saved = async () => (await platform.projects.load(project.id)) as Project;
  return { saved, gridId: grid.id };
}

const bar = () => screen.getByRole("toolbar", { name: "Панель инструмента" });

describe("canvas tool bar", () => {
  it("shows the palette while the brush is active, with nothing selected", async () => {
    await openMap([
      { id: "meadow", name: "Луг", fill: "#cfe0a8" },
      { id: "forest", name: "Лес", fill: "#86b06f" },
    ]);
    expect(screen.queryByRole("toolbar", { name: "Панель инструмента" })).toBeNull();
    act(() => useEditor.getState().setTool("brush"));
    const palette = within(bar());
    expect(palette.getByText("Карта")).toBeTruthy();
    expect(palette.getByRole("button", { name: /^Луг/ }).getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(palette.getByRole("button", { name: /^Лес/ }));
    expect(useEditor.getState().brush).toBe("forest");
    expect(palette.getByRole("button", { name: /^Лес/ }).textContent).toContain("2");
  });

  it("offers the standard set on an empty palette and picks its first terrain", async () => {
    const { saved } = await openMap([]);
    act(() => useEditor.getState().setTool("brush"));
    fireEvent.click(within(bar()).getByRole("button", { name: "Добавить стандартный набор" }));
    await waitFor(async () => expect((await saved()).terrains).toHaveLength(6));
    expect(useEditor.getState().brush).toBe("meadow");
  });

  it("switches the brush mode and sizes it by the hex cells it covers", async () => {
    await openMap([{ id: "forest", name: "Лес", fill: "#86b06f" }]);
    act(() => useEditor.getState().setTool("cellEraser"));
    const sizes = within(within(bar()).getByRole("group", { name: "Размер кисти" }));
    expect(sizes.getAllByRole("button").map((b) => b.textContent)).toEqual(["1", "7", "19"]);
    fireEvent.click(sizes.getByRole("button", { name: "19" }));
    fireEvent.click(within(bar()).getByRole("button", { name: "Заливка области (Shift)" }));
    expect(useEditor.getState()).toMatchObject({ brushSize: 3, brushMode: "fill" });
    expect([1, 2, 3].map((n) => footprint("square", n as 1 | 2 | 3))).toEqual([1, 9, 25]);
  });

  it("edits the terrain in a popover opened by a double click and closed by Esc", async () => {
    const { saved } = await openMap([{ id: "forest", name: "Лес", fill: "#86b06f" }]);
    act(() => useEditor.getState().setTool("brush"));
    fireEvent.doubleClick(within(bar()).getByRole("button", { name: /^Лес/ }));
    const popover = within(screen.getByRole("dialog", { name: "Местность проекта" }));
    fireEvent.change(popover.getByLabelText("Название местности"), { target: { value: "Чаща" } });
    await waitFor(async () => expect((await saved()).terrains[0]!.name).toBe("Чаща"));
    fireEvent.keyDown(popover.getByLabelText("Название местности"), { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(useEditor.getState().tool).toBe("brush");
  });

  it("opens a new terrain from + and deletes it from the popover", async () => {
    const { saved } = await openMap([{ id: "forest", name: "Лес", fill: "#86b06f" }]);
    act(() => useEditor.getState().setTool("brush"));
    fireEvent.click(within(bar()).getByRole("button", { name: "Добавить местность" }));
    await waitFor(async () => expect((await saved()).terrains).toHaveLength(2));
    const popover = within(screen.getByRole("dialog", { name: "Местность проекта" }));
    expect(popover.getByLabelText<HTMLInputElement>("Название местности").value).toBe(
      "Новая местность",
    );
    fireEvent.click(popover.getByRole("button", { name: "Удалить местность" }));
    await waitFor(async () => expect((await saved()).terrains).toHaveLength(1));
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(within(bar()).getByRole("button", { name: /^Лес/ }));
    fireEvent.click(within(bar()).getByRole("button", { name: /Изменить «Лес»/ }));
    fireEvent.click(screen.getByRole("button", { name: "Готово" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("picks terrains, sizes and fills by the map keys shown on the swatches", async () => {
    await openMap([
      { id: "meadow", name: "Луг", fill: "#cfe0a8" },
      { id: "forest", name: "Лес", fill: "#86b06f" },
    ]);
    const press = (key: string, code: string) => fireEvent.keyDown(window, { key, code });
    press("2", "Digit2");
    expect(useEditor.getState().brush).toBe("");
    act(() => useEditor.getState().setTool("cellEraser"));
    press("2", "Digit2");
    expect(useEditor.getState()).toMatchObject({ brush: "forest", tool: "brush" });
    const forest = within(bar()).getByRole("button", { name: /^Лес/ });
    expect(forest.querySelector("kbd")!.textContent).toBe("2");
    expect(forest.title).toBe("Лес (2): 2");
    expect(within(bar()).getByRole("button", { name: /^Нет клетки/ }).title).toContain("(0)");
    press("3", "Digit3");
    press("]", "BracketRight");
    press("]", "BracketRight");
    press("]", "BracketRight");
    press("g", "KeyG");
    expect(useEditor.getState()).toMatchObject({
      brush: "forest",
      brushSize: 3,
      brushMode: "fill",
    });
    press("0", "Digit0");
    press("[", "BracketLeft");
    expect(useEditor.getState()).toMatchObject({ brush: "off", brushSize: 2 });
  });

  it("folds to its toggle and hints the other map tools", async () => {
    await openMap([]);
    act(() => useEditor.getState().setTool("cellLabel"));
    expect(within(bar()).getByText("Щёлкните клетку, чтобы подписать её")).toBeTruthy();
    fireEvent.click(within(bar()).getByRole("button", { name: "Свернуть панель" }));
    expect(within(bar()).queryByText("Щёлкните клетку, чтобы подписать её")).toBeNull();
  });

  it("names the picked cell in place with the label tool", async () => {
    const { saved, gridId } = await openMap([]);
    act(() => useEditor.getState().setView(4, { x: 0, y: 0 }));
    act(() => useEditor.getState().setTool("cellLabel"));
    const canvas = await screen.findByTestId("canvas");
    act(() => useEditor.getState().setActiveCell({ gridId, col: 1, row: 0 }));
    fireEvent.click(canvas);
    const input = screen.getByRole("textbox", { name: /Клетка/ });
    fireEvent.change(input, { target: { value: "Замок" } });
    fireEvent.keyDown(input, { key: "Enter" });
    await waitFor(async () => {
      const grid = sideRoot((await saved()).components[0]!, "face")!.children.at(-1)!;
      expect(grid).toMatchObject({ cells: { "1,0": { terrain: "forest", label: "Замок" } } });
    });
    expect(screen.queryByRole("textbox", { name: /Клетка/ })).toBeNull();
  });
});

async function openPart() {
  const platform = createMemoryPlatform();
  const project = createProject("Heroes", "deck");
  await platform.projects.save(project);
  renderApp(`/p/${project.id}/c/${project.components[0]!.id}`, platform);
  const tree = await screen.findByRole("tree", { name: "Элементы" });
  fireEvent.click(within(tree).getAllByRole("treeitem")[0]!);
  fireEvent.click(screen.getByRole("button", { name: "Добавить взаимодействие" }));
  const joint = async () =>
    ((await platform.projects.load(project.id)) as Project).components[0]!.joints[0]!;
  return { joint };
}

describe("motion bar", () => {
  it("names the selected part and toggles the canvas test", async () => {
    await openPart();
    expect(within(bar()).getByText("Часть · поворот")).toBeTruthy();
    const test = within(bar()).getByRole("button", { name: "Проверить" });
    fireEvent.click(test);
    expect(useEditor.getState().motionTest).toBe(true);
    expect(test.getAttribute("aria-pressed")).toBe("true");
    act(() => useEditor.getState().select([]));
    expect(screen.queryByRole("toolbar", { name: "Панель инструмента" })).toBeNull();
  });

  it("saves steps, stops and the current position as the start", async () => {
    const { joint } = await openPart();
    fireEvent.click(
      within(within(bar()).getByRole("group", { name: "Шагов" })).getByRole("button", {
        name: "Больше",
      }),
    );
    await waitFor(async () => expect((await joint()).steps).toBe(13));
    fireEvent.click(within(bar()).getByRole("button", { name: "Упоры" }));
    await waitFor(async () => expect(await joint()).toMatchObject({ min: 0, max: 180 }));

    const id = (await joint()).id;
    act(() => useEditor.getState().setJointValue(id, 4));
    expect(within(bar()).getByText("Сейчас 4")).toBeTruthy();
    fireEvent.click(within(bar()).getByRole("button", { name: "Старт = текущий" }));
    await waitFor(async () => expect((await joint()).start).toBe(4));
    act(() => useEditor.getState().setJointValue(id, 1));
    fireEvent.click(within(bar()).getByRole("button", { name: "Вернуть к старту" }));
    expect(useEditor.getState().jointValues[id]).toBe(4);
  });
});
