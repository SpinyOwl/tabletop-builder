import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, screen, within } from "@testing-library/react";
import { createProject } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { stubLayoutApis } from "../../test/layout";
import { renderApp } from "../../test/renderApp";
import { useKeymap } from "../../keymap/keymapStore";
import { insertFromToolbar as insert } from "../../test/insertMenu";
import { useEditor } from "../editorStore";

beforeAll(stubLayoutApis);

afterEach(() => {
  cleanup();
  useEditor.getState().reset();
});

async function openEditor() {
  const platform = createMemoryPlatform();
  const project = createProject("Heroes", "deck");
  await platform.projects.save(project);
  renderApp(`/p/${project.id}/c/${project.templates[0]!.id}`, platform);
  return screen.findByRole("tree", { name: "Элементы" });
}

describe("insert moving parts", () => {
  it("inserts a dial and a slider as rigged parts", async () => {
    await openEditor();
    insert("Диск");
    insert("Ползунок");
    const parts = within(screen.getByRole("list", { name: "Взаимодействия" }));
    expect(parts.getByText("Диск")).toBeTruthy();
    expect(parts.getByText("поворот")).toBeTruthy();
    expect(parts.getByText("Ползунок")).toBeTruthy();
    expect(parts.getByText("сдвиг")).toBeTruthy();
  });

  it("puts a slider on its own layer with a backing, and cuts its window", async () => {
    await openEditor();
    insert("Ползунок");
    act(() => useEditor.getState().setView(4, { x: 0, y: 0 }));
    const plies = within(screen.getByRole("list", { name: "Слои" }));
    expect(
      plies.getAllByRole("listitem").map((li) => li.querySelector(".layer-name")?.textContent),
    ).toEqual(["Основа", "Ползунок", "Подложка"]);
    expect(screen.getByTestId("canvas").querySelector("mask")).not.toBeNull();
  });

  it("keeps moving parts on the bar but off on the back, saying why", async () => {
    const tree = await openEditor();
    act(() => useEditor.getState().setSide("back"));
    const dial = screen.getByRole("button", { name: "Диск" });
    expect(dial.getAttribute("aria-disabled")).toBe("true");
    expect(dial.title).toContain("только на лицевой стороне");
    const before = within(tree).queryAllByRole("treeitem").length;
    fireEvent.click(dial);
    expect(within(tree).queryAllByRole("treeitem")).toHaveLength(before);
  });

  it("inserts by a shortcut once one is bound", async () => {
    await openEditor();
    act(() => useKeymap.getState().setKeys("editor.insert.dial", ["Shift+D"]));
    fireEvent.keyDown(window, { key: "D", shiftKey: true });
    const parts = within(screen.getByRole("list", { name: "Взаимодействия" }));
    expect(parts.getByText("Диск")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Диск" }).title).toBe("Диск (Shift+D)");
  });
});
