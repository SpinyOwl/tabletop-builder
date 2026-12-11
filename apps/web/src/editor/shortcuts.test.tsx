import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import { createProject } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { useKeymap } from "../keymap/keymapStore";
import { stubLayoutApis } from "../test/layout";
import { renderApp } from "../test/renderApp";
import { useEditor } from "./editorStore";

beforeAll(stubLayoutApis);

afterEach(() => {
  cleanup();
  useEditor.getState().reset();
  useKeymap.getState().replaceAll({});
});

async function openEditor() {
  const platform = createMemoryPlatform();
  const project = createProject("Spells", "deck");
  await platform.projects.save(project);
  renderApp(`/p/${project.id}/c/${project.components[0]!.id}`, platform);
  await screen.findByRole("button", { name: "Отменить" });
}

const press = (init: KeyboardEventInit) => fireEvent.keyDown(window, init);

describe("editor shortcuts from the keymap", () => {
  it("follows a rebound tool key, in the tooltip too", async () => {
    await openEditor();
    const rect = screen.getByRole("button", { name: "Прямоугольник" });
    expect(rect.title).toBe("Прямоугольник (R)");
    act(() => useKeymap.getState().setKeys("editor.tool.rect", ["G"]));
    expect(rect.title).toBe("Прямоугольник (G)");
    press({ key: "r", code: "KeyR" });
    expect(useEditor.getState().tool).toBe("select");
    press({ key: "g", code: "KeyG" });
    expect(useEditor.getState().tool).toBe("rect");
  });

  it("picks a tool by key position with a Russian layout", async () => {
    await openEditor();
    press({ key: "е", code: "KeyT" });
    expect(useEditor.getState().tool).toBe("text");
  });

  it("drops the tooltip key of an unbound tool", async () => {
    await openEditor();
    act(() => useKeymap.getState().setKeys("editor.tool.hand", []));
    expect(screen.getByRole("button", { name: "Рука" }).title).toBe("Рука");
  });

  it("lets the map keys through without a grid", async () => {
    await openEditor();
    act(() => useEditor.getState().setTool("brush"));
    press({ key: "]", code: "BracketRight" });
    press({ key: "1", code: "Digit1" });
    expect(useEditor.getState()).toMatchObject({ brushSize: 1, brush: "" });
  });
});
