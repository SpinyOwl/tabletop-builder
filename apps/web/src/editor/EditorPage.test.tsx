import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { createNode, createProject, parseRichText, type Project } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { stubLayoutApis } from "../test/layout";
import { renderApp } from "../test/renderApp";
import { useEditor } from "./editorStore";

beforeAll(stubLayoutApis);

afterEach(() => {
  cleanup();
  useEditor.getState().reset();
});

async function openEditor(componentId?: string, prepare?: (project: Project) => void) {
  const platform = createMemoryPlatform();
  const project = createProject("Spells", "deck");
  prepare?.(project);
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

  it("puts its size, snap and zoom into the workbench status bar", async () => {
    const { container } = await openEditor();
    await screen.findByRole("button", { name: "Отменить" });
    const status = container.querySelector(".wb-status")!;
    expect(status.querySelector(".statusbar")).toBeTruthy();
    expect(status.textContent).toContain("63 × 88 мм");
    expect(status.querySelector(".storage")).toBeNull();
  });

  it("explains the mat while guides are on", async () => {
    await openEditor();
    await screen.findByRole("button", { name: "Отменить" });
    expect(screen.getByText(/Сетка 10 мм/)).toBeTruthy();
    act(() => useEditor.getState().setShowGuides(false));
    expect(screen.queryByText(/Сетка 10 мм/)).toBeNull();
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

  it("shows project variables in text", async () => {
    await openEditor(undefined, (project) => {
      project.variables.game = { type: "text", value: "Ashes" };
      const label = createNode({
        type: "text",
        name: "Title",
        box: { w: 40, h: 8, fit: "none" },
        content: parseRichText("{{game}}"),
      });
      project.components[0]!.face.children.push(label);
    });
    await screen.findByRole("button", { name: "Отменить" });
    useEditor.getState().setView(4, { x: 0, y: 0 });
    const canvas = await screen.findByTestId("canvas");
    await waitFor(() => expect(canvas.textContent).toContain("Ashes"));
  });

  it("reports an unknown component", async () => {
    await openEditor("c_missing");
    expect(await screen.findByText("Компонент не найден.")).toBeTruthy();
  });
});
