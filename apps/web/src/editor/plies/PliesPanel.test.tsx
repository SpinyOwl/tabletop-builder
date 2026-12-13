import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { createProject } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { stubLayoutApis } from "../../test/layout";
import { renderApp } from "../../test/renderApp";
import { useEditor } from "../editorStore";
import { usePlyEditor } from "./plyStore";

beforeAll(stubLayoutApis);

afterEach(() => {
  cleanup();
  useEditor.getState().reset();
  usePlyEditor.getState().reset();
});

async function openEditor() {
  const platform = createMemoryPlatform();
  const project = createProject("Heroes", "deck");
  await platform.projects.save(project);
  renderApp(`/p/${project.id}/c/${project.templates[0]!.id}`, platform);
  const tree = await screen.findByRole("tree", { name: "Элементы" });
  return { tree, count: within(tree).getAllByRole("treeitem").length };
}

const plyNames = () =>
  within(screen.getByRole("list", { name: "Слои" }))
    .getAllByRole("listitem")
    .map((li) => li.querySelector(".layer-name")!.textContent);

describe("layers panel", () => {
  it("shows a plain card as one implicit layer", async () => {
    await openEditor();
    expect(plyNames()).toEqual(["Основа"]);
    const remove = screen.getByRole("button", { name: /Удалить слой/ });
    expect((remove as HTMLButtonElement).disabled).toBe(true);
  });

  it("adds a layer on top, lists its elements and new elements land on it", async () => {
    const { tree, count } = await openEditor();
    fireEvent.click(screen.getByRole("button", { name: "Добавить слой над активным" }));
    expect(plyNames()).toEqual(["Слой", "Основа"]);
    expect(within(tree).queryAllByRole("treeitem")).toHaveLength(0);
    expect(screen.getByRole("button", { name: /Элементы.*Слой/ })).toBeTruthy();

    fireEvent.click(screen.getByText("Основа", { selector: ".layer-name" }));
    expect(within(tree).getAllByRole("treeitem")).toHaveLength(count);
  });

  it("follows the selection, reorders, hides and deletes layers", async () => {
    const { tree, count } = await openEditor();
    fireEvent.click(screen.getByRole("button", { name: "Добавить слой над активным" }));
    const top = usePlyEditor.getState().active;
    fireEvent.click(screen.getByText("Основа", { selector: ".layer-name" }));
    fireEvent.click(within(tree).getAllByRole("treeitem")[0]!);
    expect(usePlyEditor.getState().active).not.toBe(top);

    fireEvent.click(screen.getByRole("button", { name: "Поднять слой" }));
    expect(plyNames()).toEqual(["Основа", "Слой"]);

    const row = screen.getByText("Слой", { selector: ".layer-name" }).closest("li")!;
    fireEvent.click(within(row).getByRole("button", { name: "Скрыть" }));
    expect(usePlyEditor.getState().hidden).toEqual([top]);

    fireEvent.click(screen.getByText("Слой", { selector: ".layer-name" }));
    fireEvent.click(screen.getByRole("button", { name: /Удалить слой/ }));
    expect(plyNames()).toEqual(["Основа"]);
    expect(within(tree).getAllByRole("treeitem")).toHaveLength(count);
  });
});
