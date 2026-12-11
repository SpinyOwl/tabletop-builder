import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { createNode, createProject, type GridNode, type Project } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { stubLayoutApis } from "../../test/layout";
import { renderApp } from "../../test/renderApp";
import { sideRoot } from "../commands";
import { useEditor } from "../editorStore";

beforeAll(stubLayoutApis);

afterEach(() => {
  cleanup();
  useEditor.getState().reset();
});

async function openMap() {
  const platform = createMemoryPlatform();
  const project = createProject("Map", "deck");
  const grid = createNode({
    type: "grid",
    kind: "hex",
    cols: 3,
    rows: 3,
    cell: 10,
    cells: { "0,0": { terrain: "forest" }, "1,0": { terrain: "forest" } },
  });
  sideRoot(project.components[0]!, "face")!.children.push(grid);
  await platform.projects.save(project);
  renderApp(`/p/${project.id}/c/${project.components[0]!.id}`, platform);
  await screen.findByRole("tree", { name: "Слои" });
  useEditor.getState().select([grid.id]);
  await screen.findByRole("heading", { name: "Местность" });
  const saved = async () => (await platform.projects.load(project.id)) as Project;
  const savedGrid = async () =>
    sideRoot((await saved()).components[0]!, "face")!.children.at(-1) as GridNode;
  return { saved, savedGrid };
}

describe("grid inspector", () => {
  it("edits hex orientation and cell labels", async () => {
    const { savedGrid } = await openMap();
    fireEvent.change(screen.getByLabelText("Ориентация"), { target: { value: "flat" } });
    fireEvent.change(screen.getByLabelText("Подписи клеток"), { target: { value: "a1" } });
    await waitFor(async () =>
      expect(await savedGrid()).toMatchObject({ orientation: "flat", labels: "a1" }),
    );
    fireEvent.change(screen.getByLabelText("Тип"), { target: { value: "square" } });
    expect(screen.queryByLabelText("Ориентация")).toBeNull();
  });

  it("adds the standard terrains, counts cells and picks the brush", async () => {
    const { saved } = await openMap();
    fireEvent.click(screen.getByRole("button", { name: "Добавить стандартный набор" }));
    await waitFor(async () => expect((await saved()).terrains).toHaveLength(6));
    const forest = screen.getByRole("button", { name: /Лес/ });
    expect(forest.textContent).toContain("2");
    fireEvent.click(forest);
    expect(useEditor.getState().brush).toBe("forest");
    fireEvent.change(screen.getByLabelText("Название местности"), { target: { value: "Чаща" } });
    await waitFor(async () => expect((await saved()).terrains[1]!.name).toBe("Чаща"));
  });

  it("names, paints and removes the cell picked with the label tool", async () => {
    const { savedGrid } = await openMap();
    const gridId = useEditor.getState().selection[0]!;
    act(() => useEditor.getState().setActiveCell({ gridId, col: 2, row: 1 }));
    await screen.findByRole("heading", { name: "Клетка 0302" });
    fireEvent.change(screen.getByLabelText("Метка"), { target: { value: "Замок" } });
    fireEvent.click(screen.getByLabelText("Нет клетки"));
    await waitFor(async () =>
      expect((await savedGrid()).cells["2,1"]).toEqual({ label: "Замок", off: true }),
    );
  });

  it("moves the map into a linked table and writes cell names there", async () => {
    const { saved, savedGrid } = await openMap();
    fireEvent.click(screen.getByRole("button", { name: "Добавить стандартный набор" }));
    await waitFor(async () => expect((await saved()).terrains).toHaveLength(6));
    fireEvent.click(screen.getByRole("button", { name: "Перенести карту в новую таблицу" }));
    await screen.findByRole("button", { name: "Открыть таблицу" });
    const rows = async () => (await saved()).tables.at(-1)!.rows.map((r) => Object.values(r.cells));
    await waitFor(async () =>
      expect(await rows()).toEqual([
        ["0101", "Лес", ""],
        ["0201", "Лес", ""],
      ]),
    );
    expect((await savedGrid()).cellsTable).toBe((await saved()).tables.at(-1)!.id);
    const gridId = useEditor.getState().selection[0]!;
    act(() => useEditor.getState().setActiveCell({ gridId, col: 2, row: 1 }));
    fireEvent.change(await screen.findByLabelText("Метка"), { target: { value: "Замок" } });
    await waitFor(async () => expect((await rows()).at(-1)).toEqual(["0302", "Замок"]));
    expect((await savedGrid()).cells["2,1"]).toBeUndefined();
  });
});
