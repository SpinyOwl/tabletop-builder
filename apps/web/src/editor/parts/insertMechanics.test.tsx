import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, screen, within } from "@testing-library/react";
import { createProject } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { stubLayoutApis } from "../../test/layout";
import { renderApp } from "../../test/renderApp";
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
  renderApp(`/p/${project.id}/c/${project.components[0]!.id}`, platform);
  return screen.findByRole("tree", { name: "Элементы" });
}

function insert(name: string) {
  fireEvent.click(screen.getAllByRole("button", { name: /Вставить/ })[0]!);
  fireEvent.click(screen.getByRole("menuitem", { name: name }));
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

  it("cuts a window into the selected layer", async () => {
    const tree = await openEditor();
    fireEvent.click(within(tree).getAllByRole("treeitem").at(-1)!);
    insert("Окно");
    act(() => useEditor.getState().setView(4, { x: 0, y: 0 }));
    expect(within(tree).getByText("Окно")).toBeTruthy();
    expect(screen.getByTestId("canvas").querySelector("mask")).not.toBeNull();
  });

  it("offers no moving parts on the back", async () => {
    await openEditor();
    useEditor.getState().setSide("back");
    fireEvent.click(screen.getAllByRole("button", { name: /Вставить/ })[0]!);
    expect(screen.queryByRole("menuitem", { name: "Диск" })).toBeNull();
  });
});
