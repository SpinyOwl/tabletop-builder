import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { createProject, type Project } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { stubLayoutApis } from "../../test/layout";
import { renderApp } from "../../test/renderApp";
import { useEditor } from "../editorStore";
import { usePlyEditor } from "../plies/plyStore";

beforeAll(stubLayoutApis);

afterEach(() => {
  cleanup();
  useEditor.getState().reset();
  usePlyEditor.getState().reset();
});

async function openLayered() {
  const platform = createMemoryPlatform();
  const project = createProject("Heroes", "deck");
  await platform.projects.save(project);
  renderApp(`/p/${project.id}/c/${project.templates[0]!.id}`, platform);
  const tree = await screen.findByRole("tree", { name: "Элементы" });
  fireEvent.click(screen.getByRole("button", { name: "Добавить слой над активным" }));
  const load = async (): Promise<Project> => (await platform.projects.load(project.id))!;
  return { tree, templateId: project.templates[0]!.id, load };
}

const select = (name: string) => screen.getByRole("combobox", { name });

describe("layer properties and moving elements", () => {
  it("edits the active layer's material, print and outline", async () => {
    await openLayered();
    expect(screen.getByText("Слой «Слой»")).toBeTruthy();
    fireEvent.change(select("Материал"), { target: { value: "board" } });
    expect((screen.getByRole("spinbutton", { name: "Толщина" }) as HTMLInputElement).value).toBe(
      "1.5",
    );
    fireEvent.change(select("Печать"), { target: { value: "none" } });
    fireEvent.change(select("Контур"), { target: { value: "own" } });
    expect(screen.getAllByRole("combobox", { name: "Форма" })).toHaveLength(2);
    const row = screen.getByText("Слой", { selector: ".layer-name" }).closest("li")!;
    expect(within(row).getByText(/картон · 1,5 мм/)).toBeTruthy();
  });

  it("moves a selected element to another layer from the inspector and by keys", async () => {
    const { tree } = await openLayered();
    fireEvent.click(screen.getByText("Основа", { selector: ".layer-name" }));
    fireEvent.click(within(tree).getAllByRole("treeitem")[0]!);
    const id = useEditor.getState().selection[0]!;
    const field = select("Слой") as HTMLSelectElement;
    const option = (label: string) =>
      [...field.options].find((o) => o.textContent === label)!.value;
    const top = option("Слой");
    const base = option("Основа");
    fireEvent.change(field, { target: { value: top } });
    expect(usePlyEditor.getState().active).toBe(top);
    expect(useEditor.getState().selection).toEqual([id]);

    fireEvent.keyDown(window, { key: "ArrowDown", ctrlKey: true, altKey: true });
    expect(usePlyEditor.getState().active).toBe(base);
  });
});
