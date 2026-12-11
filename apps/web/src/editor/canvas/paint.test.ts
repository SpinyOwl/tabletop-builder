import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  TableSchema,
  createNode,
  createProject,
  withGridTables,
  type GridNode,
  type Project,
} from "@ttb/core";
import { produce } from "immer";
import { sideRoot } from "../commands";
import { useEditor } from "../editorStore";
import { pointerDown, pointerMove, pointerUp, type Drag, type PointerContext } from "./pointer";

function setup(cellsTable?: string) {
  let project: Project = createProject("Map", "deck");
  project.terrains = [{ id: "forest", name: "Forest", fill: "#86b06f" }];
  project.tables.push(TableSchema.parse({ id: "map", name: "Map", columns: [], rows: [] }));
  const grid = createNode({ type: "grid", kind: "square", cols: 3, rows: 3, cell: 10, cellsTable });
  sideRoot(project.components[0]!, "face")!.children = [grid];
  const component = project.components[0]!;
  let drag: Drag | null = null;
  const commit = vi.fn();
  const ctx = (): PointerContext => ({
    root: withGridTables(sideRoot(project.components[0]!, "face")!, project),
    component,
    componentId: component.id,
    editor: useEditor.getState(),
    spaceHeld: false,
    drag,
    setDrag: (d) => (drag = d),
    update: (recipe) => (project = produce(project, recipe)),
    begin: vi.fn(),
    commit,
    onPlaceImage: vi.fn(),
  });
  const cells = () => (sideRoot(project.components[0]!, "face")!.children[0] as GridNode).cells;
  const table = () => project.tables.find((t) => t.id === "map")!;
  return { ctx, cells, commit, table };
}

const at = (x: number, y: number, keys: { shiftKey?: boolean; altKey?: boolean } = {}) => ({
  p: { x, y },
  clientX: 0,
  clientY: 0,
  button: 0,
  detail: 1,
  shiftKey: false,
  altKey: false,
  ctrlKey: false,
  metaKey: false,
  target: null,
  ...keys,
});

beforeEach(() => useEditor.getState().reset());

describe("map brush gestures", () => {
  it("paints every cell a stroke crosses with the first terrain by default", () => {
    const { ctx, cells, commit } = setup();
    useEditor.getState().setTool("brush");
    pointerDown(ctx(), at(5, 5));
    pointerMove(ctx(), at(15, 5));
    pointerMove(ctx(), at(15, 15));
    pointerUp(ctx());
    expect(Object.keys(cells()).sort()).toEqual(["0,0", "1,0", "1,1"]);
    expect(cells()["1,1"]).toEqual({ terrain: "forest" });
    expect(commit).toHaveBeenCalledOnce();
  });

  it("fills an area with Shift, picks with Alt and erases cells", () => {
    const { ctx, cells } = setup();
    useEditor.getState().setTool("cellEraser");
    pointerDown(ctx(), at(25, 25));
    pointerUp(ctx());
    expect(cells()["2,2"]).toEqual({ off: true });
    useEditor.getState().setTool("brush");
    pointerDown(ctx(), at(5, 5, { shiftKey: true }));
    expect(Object.keys(cells())).toHaveLength(9);
    expect(cells()["2,2"]).toEqual({ off: true });
    pointerDown(ctx(), at(25, 25, { altKey: true }));
    expect(useEditor.getState().brush).toBe("off");
  });

  it("paints the whole footprint of a bigger brush on press and drag", () => {
    const { ctx, cells } = setup();
    useEditor.getState().setTool("brush");
    useEditor.getState().setBrushSize(2);
    pointerDown(ctx(), at(5, 5));
    expect(Object.keys(cells()).sort()).toEqual(["0,0", "0,1", "1,0", "1,1"]);
    pointerMove(ctx(), at(25, 25));
    pointerUp(ctx());
    expect(Object.keys(cells())).toHaveLength(7);
    expect(cells()["2,0"]).toBeUndefined();
  });

  it("fills and picks by the mode of the bar, then goes back to painting", () => {
    const { ctx, cells } = setup();
    useEditor.getState().setTool("brush");
    useEditor.getState().setBrushMode("fill");
    pointerDown(ctx(), at(5, 5));
    expect(Object.keys(cells())).toHaveLength(9);
    useEditor.getState().setBrush("off");
    useEditor.getState().setBrushMode("pick");
    pointerDown(ctx(), at(25, 25));
    expect(useEditor.getState()).toMatchObject({ brush: "forest", brushMode: "paint" });
  });

  it("opens the clicked cell in the inspector with the label tool", () => {
    const { ctx, cells } = setup();
    useEditor.getState().setTool("cellLabel");
    pointerDown(ctx(), at(15, 25));
    const { selection, activeCell } = useEditor.getState();
    expect(selection).toHaveLength(1);
    expect(activeCell).toMatchObject({ gridId: selection[0], col: 1, row: 2 });
    expect(cells()).toEqual({});
  });

  it("paints a grid linked to a table into the table and cuts cells out of the grid", () => {
    const { ctx, cells, table } = setup("map");
    useEditor.getState().setTool("brush");
    pointerDown(ctx(), at(5, 5));
    pointerMove(ctx(), at(15, 5));
    pointerUp(ctx());
    expect(table().rows.map((r) => Object.values(r.cells))).toEqual([
      ["0101", "Forest"],
      ["0201", "Forest"],
    ]);
    expect(cells()).toEqual({});
    pointerDown(ctx(), at(15, 5, { altKey: true }));
    expect(useEditor.getState().brush).toBe("forest");
    useEditor.getState().setTool("cellEraser");
    pointerDown(ctx(), at(5, 5));
    pointerUp(ctx());
    expect(cells()["0,0"]).toEqual({ off: true });
    expect(table().rows).toHaveLength(2);
  });
});
