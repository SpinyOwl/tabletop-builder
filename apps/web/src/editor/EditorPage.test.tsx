import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { createProject } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { renderApp } from "../test/renderApp";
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

async function openEditor(componentId?: string) {
  const platform = createMemoryPlatform();
  const project = createProject("Spells", "deck");
  await platform.projects.save(project);
  const id = componentId ?? project.components[0]!.id;
  const app = renderApp(`/p/${project.id}/c/${id}`, platform);
  return { ...app, project };
}

describe("editor page", () => {
  it("shows the canvas of the component", async () => {
    await openEditor();
    const undo = await screen.findByRole("button", { name: "Отменить" });
    expect(undo).toHaveProperty("disabled", true);
    useEditor.getState().setView(4, { x: 0, y: 0 });
    expect(await screen.findByTestId("canvas")).toBeTruthy();
  });

  it("adds a back side when switching to it", async () => {
    const { project, platform } = await openEditor();
    fireEvent.click(await screen.findByRole("button", { name: "Рубашка" }));
    expect(useEditor.getState().side).toBe("back");
    await waitFor(async () => {
      const saved = await platform.projects.load(project.id);
      expect(saved?.components[0]?.back).toBeTruthy();
    });
  });

  it("reports an unknown component", async () => {
    await openEditor("c_missing");
    expect(await screen.findByText("Компонент не найден.")).toBeTruthy();
  });
});
