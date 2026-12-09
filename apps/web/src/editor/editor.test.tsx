import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { createProject } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { renderApp } from "../test/renderApp";
import { useEditor } from "./editorStore";

beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    readonly callback: ResizeObserverCallback;
    constructor(callback: ResizeObserverCallback) {
      this.callback = callback;
    }
    observe() {
      /* jsdom has no layout */
    }
    unobserve() {
      /* jsdom has no layout */
    }
    disconnect() {
      /* jsdom has no layout */
    }
  };
});

afterEach(() => {
  cleanup();
  useEditor.getState().reset();
});

async function openEditor() {
  const platform = createMemoryPlatform();
  const project = createProject("Spells", "deck");
  await platform.projects.save(project);
  const component = project.components[0]!;
  const utils = renderApp(`/p/${project.id}/c/${component.id}`, platform);
  await screen.findByRole("tree", { name: "Слои" });
  useEditor.getState().setView(4, { x: 0, y: 0 });
  return { ...utils, project, component };
}

const layers = () => within(screen.getByRole("tree", { name: "Слои" })).getAllByRole("treeitem");
const key = (k: string, init: KeyboardEventInit = {}) =>
  fireEvent.keyDown(window, { key: k, ...init });

describe("editor", () => {
  it("shows the component inspector with nothing selected", async () => {
    const { component } = await openEditor();
    expect(screen.getByDisplayValue(component.name)).toBeTruthy();
    expect(await screen.findByTestId("canvas")).toBeTruthy();
  });

  it("edits every node type through the inspector", async () => {
    await openEditor();
    for (const [icon, name] of [
      ["⚙", "Шестерня"],
      ["#", "Сетка"],
      ["⁂", "Повтор"],
    ] as const) {
      fireEvent.click(screen.getByRole("button", { name: `${icon} ${name}` }));
      expect(screen.getAllByRole("heading", { name }).length).toBeGreaterThan(0);
    }
    for (const item of layers()) {
      fireEvent.click(item);
      expect(screen.getByLabelText("X")).toBeTruthy();
    }
    fireEvent.change(screen.getByLabelText("X"), { target: { value: "7" } });
    fireEvent.blur(screen.getByLabelText("X"));
    expect(useEditor.getState().selection).toHaveLength(1);
  });

  it("runs keyboard shortcuts", async () => {
    await openEditor();
    const count = layers().length;
    key("a", { ctrlKey: true });
    const selected = useEditor.getState().selection.length;
    expect(selected).toBeGreaterThan(0);
    key("d", { ctrlKey: true });
    expect(layers().length).toBe(count + selected);
    key("ArrowRight", { shiftKey: true });
    key("g", { ctrlKey: true });
    expect(useEditor.getState().selection).toHaveLength(1);
    key("z", { ctrlKey: true });
    key("z", { ctrlKey: true, shiftKey: true });
    key("y", { ctrlKey: true });
    key("Delete");
    expect(useEditor.getState().selection).toEqual([]);
    key("r");
    expect(useEditor.getState().tool).toBe("rect");
    key("Escape");
    expect(useEditor.getState().tool).toBe("select");
    key("0", { ctrlKey: true });
  });

  it("switches sides, snapping, guides and zoom", async () => {
    await openEditor();
    fireEvent.click(screen.getByRole("button", { name: "Рубашка" }));
    expect(useEditor.getState().side).toBe("back");
    fireEvent.change(screen.getByRole("combobox", { name: /Шаг/ }), {
      target: { value: "1" },
    });
    expect(useEditor.getState().snap).toBe(1);
    fireEvent.click(screen.getByRole("checkbox", { name: /Направляющие/ }));
    expect(useEditor.getState().showGuides).toBe(false);
    fireEvent.click(screen.getByRole("button", { name: "Прямоугольник" }));
    expect(useEditor.getState().tool).toBe("rect");
  });
});
