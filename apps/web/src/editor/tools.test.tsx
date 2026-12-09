import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { createProject, type Project } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { renderApp } from "../test/renderApp";
import { sideRoot } from "./commands";
import { useEditor } from "./editorStore";

beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe() {
      /* jsdom has no layout */
    }
    unobserve() {
      /* jsdom has no layout */
    }
    disconnect() {
      /* jsdom has no layout */
    }
  } as unknown as typeof ResizeObserver;
});

afterEach(() => {
  cleanup();
  useEditor.getState().reset();
});

async function openEditor() {
  const platform = createMemoryPlatform();
  const project = createProject("Spells", "deck");
  await platform.projects.save(project);
  renderApp(`/p/${project.id}/c/${project.components[0]!.id}`, platform);
  await screen.findByRole("button", { name: "Отменить" });
  const layerCount = async () => {
    const saved = (await platform.projects.load(project.id)) as Project;
    return sideRoot(saved.components[0]!, "face")!.children.length;
  };
  return { layerCount, initial: sideRoot(project.components[0]!, "face")!.children.length };
}

const key = (k: string, init: KeyboardEventInit = {}) =>
  fireEvent.keyDown(window, { key: k, ...init });

describe("editor tools", () => {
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
    fireEvent.click(screen.getByRole("button", { name: "⚙ Шестерня" }));
    expect(useEditor.getState().selection).toHaveLength(1);
    await waitFor(async () => expect(await layerCount()).toBe(initial + 1));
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
