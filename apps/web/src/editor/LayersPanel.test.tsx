import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, screen, within } from "@testing-library/react";
import { createProject } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { stubLayoutApis } from "../test/layout";
import { renderApp } from "../test/renderApp";
import { useEditor } from "./editorStore";

beforeAll(stubLayoutApis);

afterEach(() => {
  cleanup();
  useEditor.getState().reset();
});

async function openEditor() {
  const platform = createMemoryPlatform();
  const project = createProject("Spells", "deck");
  await platform.projects.save(project);
  renderApp(`/p/${project.id}/c/${project.components[0]!.id}`, platform);
  return screen.findByRole("tree", { name: "Элементы" });
}

const items = (tree: HTMLElement) => within(tree).getAllByRole("treeitem");

describe("layers panel", () => {
  it("selects a layer on click and toggles it with Shift", async () => {
    const tree = await openEditor();
    const [first, second] = items(tree);
    fireEvent.click(first!);
    expect(items(tree)[0]!.getAttribute("aria-selected")).toBe("true");
    fireEvent.click(second!, { shiftKey: true });
    expect(useEditor.getState().selection).toHaveLength(2);
  });

  it("hides, locks and reorders a layer", async () => {
    const tree = await openEditor();
    const firstName = items(tree)[0]!.textContent;
    fireEvent.click(within(items(tree)[0]!).getByTitle("Скрыть"));
    expect(within(items(tree)[0]!).getByTitle("Показать")).toBeTruthy();
    fireEvent.click(within(items(tree)[0]!).getByTitle("Закрепить"));
    expect(within(items(tree)[0]!).getByTitle("Открепить")).toBeTruthy();
    fireEvent.click(items(tree)[0]!);
    fireEvent.click(screen.getByTitle("Назад (ниже)"));
    expect(items(tree)[0]!.textContent).not.toBe(firstName);
  });

  it("shows the bound field as a chip", async () => {
    const tree = await openEditor();
    expect(within(tree).getByText("{Name}")).toBeTruthy();
  });

  it("collapses to its header and remembers it", async () => {
    await openEditor();
    const toggle = screen.getByRole("button", { name: "Элементы" });
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    fireEvent.click(toggle);
    expect(screen.queryByRole("tree", { name: "Элементы" })).toBeNull();
    expect(localStorage.getItem("ttb:layers.open")).toBe("closed");
    fireEvent.click(toggle);
    expect(screen.getByRole("tree", { name: "Элементы" })).toBeTruthy();
  });

  it("inserts a ready-made layer from the header menu", async () => {
    const tree = await openEditor();
    const before = items(tree).length;
    const header = screen.getByRole("button", { name: "Элементы" }).closest(".layers-head")!;
    fireEvent.click(within(header as HTMLElement).getByTitle("Вставить"));
    fireEvent.click(screen.getByRole("menuitem", { name: /Шестерня/ }));
    expect(items(tree)).toHaveLength(before + 1);
  });

  it("says when the component has no back", async () => {
    await openEditor();
    act(() => useEditor.getState().setSide("back"));
    expect(screen.getByText("У компонента нет рубашки.")).toBeTruthy();
  });
});
