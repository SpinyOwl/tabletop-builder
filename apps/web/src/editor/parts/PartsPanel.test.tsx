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

describe("parts panel", () => {
  it("makes two selected layers one part with a dial, then dissolves it", async () => {
    const tree = await openEditor();
    expect(
      screen.getByRole("button", { name: /Взаимодействия/ }).getAttribute("aria-expanded"),
    ).toBe("false");
    const [first, second] = within(tree).getAllByRole("treeitem");
    fireEvent.click(first!);
    fireEvent.click(second!, { shiftKey: true });
    fireEvent.click(screen.getByRole("button", { name: "Добавить взаимодействие" }));

    const parts = screen.getByRole("list", { name: "Взаимодействия" });
    expect(within(parts).getByText("Часть")).toBeTruthy();
    expect(within(parts).getByText("поворот")).toBeTruthy();
    expect(useEditor.getState().selection).toHaveLength(1);
    expect(screen.getByLabelText("Печатать отдельно")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Убрать взаимодействие" }));
    expect(
      screen.getByRole("button", { name: /Взаимодействия/ }).getAttribute("aria-expanded"),
    ).toBe("false");
  });

  it("makes a part with Ctrl+Shift+P and selects it from the list", async () => {
    const tree = await openEditor();
    fireEvent.click(within(tree).getAllByRole("treeitem")[0]!);
    fireEvent.keyDown(window, { key: "P", ctrlKey: true, shiftKey: true });
    const parts = screen.getByRole("list", { name: "Взаимодействия" });
    useEditor.getState().select([]);
    fireEvent.click(within(parts).getByText("Часть"));
    expect(useEditor.getState().selection).toHaveLength(1);
  });

  it("shows the exploded view: separate parts laid out under the card", async () => {
    const tree = await openEditor();
    const explode = screen.getByRole("button", { name: /Разобранный вид/ });
    expect((explode as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(within(tree).getAllByRole("treeitem")[0]!);
    fireEvent.keyDown(window, { key: "P", ctrlKey: true, shiftKey: true });
    act(() => useEditor.getState().setView(4, { x: 0, y: 0 }));
    expect(screen.queryByTestId("exploded-parts")).toBeNull();
    fireEvent.click(explode);
    const exploded = screen.getByTestId("exploded-parts");
    expect(within(exploded as unknown as HTMLElement).getByText("Часть")).toBeTruthy();
  });
});
