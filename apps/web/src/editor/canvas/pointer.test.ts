import { beforeEach, describe, expect, it, vi } from "vitest";
import { createProject, findNode, type GroupNode, type Project } from "@ttb/core";
import { produce } from "immer";
import { globalBounds, sideRoot } from "../commands";
import { useEditor } from "../editorStore";
import {
  cursorFor,
  pointerDown,
  pointerMove,
  pointerUp,
  type Drag,
  type PointerContext,
  type PointerInput,
} from "./pointer";
import { handlePoint, makeNode, resizeBox, snapBox } from "./geometry";

function setup() {
  let project: Project = createProject("P", "deck");
  const component = project.components[0]!;
  let drag: Drag | null = null;
  const root = () => sideRoot(project.components[0]!, "face")!;
  const ctx = (): PointerContext => ({
    root: root(),
    component,
    componentId: component.id,
    editor: useEditor.getState(),
    spaceHeld: false,
    drag,
    setDrag: (d) => (drag = d),
    update: (recipe) => (project = produce(project, recipe)),
    begin: vi.fn(),
    commit: vi.fn(),
    onPlaceImage: vi.fn(),
  });
  /** Adds two rects at the same spot on top of everything: [lower, upper]. */
  const stacked = () => {
    const ids = [0, 1].map(() => makeNode("rect", { x: 100, y: 100, w: 10, h: 10 })!);
    project = produce(project, (d) => {
      sideRoot(d.components[0]!, "face")!.children.push(...ids);
    });
    return ids.map((n) => n.id) as [string, string];
  };
  return { ctx, root, getDrag: () => drag, stacked };
}

function input(p: { x: number; y: number }, extra: Partial<PointerInput> = {}): PointerInput {
  return {
    p,
    clientX: p.x * 4,
    clientY: p.y * 4,
    button: 0,
    detail: 1,
    shiftKey: false,
    altKey: false,
    ctrlKey: false,
    metaKey: false,
    target: null,
    ...extra,
  };
}

function target(id: string): Element {
  const el = document.createElement("div");
  el.setAttribute("data-node-id", id);
  return el;
}

function firstUnlocked(root: GroupNode) {
  return root.children.find((n) => !n.locked)!;
}

beforeEach(() => {
  useEditor.getState().reset();
  useEditor.getState().setView(4, { x: 0, y: 0 });
  useEditor.getState().setSnap(0);
});

describe("pointer gestures", () => {
  it("creates a shape by dragging with a shape tool", () => {
    const { ctx, root, getDrag } = setup();
    useEditor.getState().setTool("rect");
    const before = root().children.length;
    pointerDown(ctx(), input({ x: 2, y: 2 }));
    pointerMove(ctx(), input({ x: 12, y: 7 }));
    expect(getDrag()).toMatchObject({ kind: "create", current: { x: 12, y: 7 } });
    pointerUp(ctx());
    const added = root().children.at(-1)!;
    expect(root().children).toHaveLength(before + 1);
    expect(added).toMatchObject({ type: "rect", w: 10, h: 5 });
    expect(useEditor.getState()).toMatchObject({ tool: "select", selection: [added.id] });
  });

  it("creates a default-sized text on a click", () => {
    const { ctx, root } = setup();
    useEditor.getState().setTool("text");
    pointerDown(ctx(), input({ x: 3, y: 3 }));
    pointerUp(ctx());
    expect(root().children.at(-1)).toMatchObject({ type: "text", box: { w: 20, h: 8 } });
  });

  it("moves the clicked node after the drag threshold", () => {
    const { ctx, root } = setup();
    const node = firstUnlocked(root());
    const { x, y } = node.transform;
    const c = ctx();
    pointerDown(c, input({ x: 0, y: 0 }, { target: target(node.id) }));
    expect(useEditor.getState().selection).toEqual([node.id]);
    expect(c.begin).toHaveBeenCalled();
    pointerMove(ctx(), input({ x: 0.1, y: 0 }));
    expect(findNode(root(), node.id)!.transform.x).toBe(x);
    pointerMove(ctx(), input({ x: 5, y: 3 }));
    pointerMove(ctx(), input({ x: 5, y: 3 }, { altKey: true }));
    expect(findNode(root(), node.id)!.transform).toMatchObject({ x: x + 5, y: y + 3 });
    const end = ctx();
    pointerUp(end);
    expect(end.commit).toHaveBeenCalled();
  });

  it("snaps a moved layer to the card centre and shows a guide", () => {
    const { ctx, root, getDrag } = setup();
    const W = ctx().component.width;
    const node = root().children.find((n) => !n.locked && globalBounds(root(), n.id)!.w < W / 2)!;
    const b = globalBounds(root(), node.id)!;
    const dx = W / 2 - (b.x + b.w / 2) + 0.3;
    pointerDown(ctx(), input({ x: 0, y: 0 }, { target: target(node.id) }));
    pointerMove(ctx(), input({ x: dx, y: 0 }));
    expect(getDrag()).toMatchObject({
      guides: expect.arrayContaining([{ axis: "x", at: W / 2, kind: "centre" }]),
    });
    const after = globalBounds(root(), node.id)!;
    expect(after.x + after.w / 2).toBeCloseTo(W / 2);
    pointerMove(ctx(), input({ x: dx, y: 0 }, { altKey: true }));
    expect(getDrag()).toMatchObject({ guides: [] });
  });

  it("toggles with shift and clears on empty space", () => {
    const { ctx, root, getDrag } = setup();
    const node = firstUnlocked(root());
    pointerDown(ctx(), input({ x: 0, y: 0 }, { target: target(node.id), shiftKey: true }));
    expect(useEditor.getState().selection).toEqual([node.id]);
    pointerDown(ctx(), input({ x: -50, y: -50 }));
    expect(useEditor.getState().selection).toEqual([]);
    expect(getDrag()?.kind).toBe("marquee");
  });

  it("selects nodes inside a marquee", () => {
    const { ctx } = setup();
    pointerDown(ctx(), input({ x: -10, y: -10 }));
    pointerMove(ctx(), input({ x: 100, y: 100 }));
    pointerUp(ctx());
    expect(useEditor.getState().selection.length).toBeGreaterThan(0);
  });

  it("resizes the single selected node from a handle", () => {
    const { ctx, root } = setup();
    const node = root().children.find((n) => n.type === "rect" && !n.locked)!;
    useEditor.getState().select([node.id]);
    const handle = document.createElement("div");
    handle.setAttribute("data-handle", "se");
    pointerDown(ctx(), input({ x: 0, y: 0 }, { target: handle }));
    pointerMove(ctx(), input({ x: 2, y: 1 }));
    expect(findNode(root(), node.id)).toMatchObject({
      w: (node as { w: number }).w + 2,
      h: (node as { h: number }).h + 1,
    });
  });

  it("pans with the hand tool and places images with the image tool", () => {
    const { ctx } = setup();
    useEditor.getState().setTool("hand");
    pointerDown(ctx(), input({ x: 0, y: 0 }));
    pointerMove(ctx(), input({ x: 2, y: 0 }));
    expect(useEditor.getState().pan.x).toBeCloseTo(-2);
    pointerUp(ctx());
    useEditor.getState().setTool("image");
    const c = ctx();
    pointerDown(c, input({ x: 1, y: 2 }));
    expect(c.onPlaceImage).toHaveBeenCalledWith({ x: 1, y: 2 });
  });

  it("picks the cursor for the tool and drag", () => {
    expect(
      cursorFor({ kind: "pan", startScreen: { x: 0, y: 0 }, pan: { x: 0, y: 0 } }, "select", false),
    ).toBe("grabbing");
    expect(cursorFor(null, "select", true)).toBe("grab");
    expect(cursorFor(null, "select", false)).toBe("default");
    expect(cursorFor(null, "rect", false)).toBe("crosshair");
  });
});

describe("stacked layers", () => {
  it("drags the selected layer when another layer covers it", () => {
    const { ctx, root, stacked } = setup();
    const [lower, upper] = stacked();
    useEditor.getState().select([lower]);
    pointerDown(ctx(), input({ x: 105, y: 105 }, { target: target(upper) }));
    pointerMove(ctx(), input({ x: 108, y: 109 }, { altKey: true }));
    pointerUp(ctx());
    expect(useEditor.getState().selection).toEqual([lower]);
    expect(findNode(root(), lower)!.transform).toMatchObject({ x: 103, y: 104 });
    expect(findNode(root(), upper)!.transform).toMatchObject({ x: 100, y: 100 });
  });

  it("selects the covering layer on a click without a drag", () => {
    const { ctx, root, stacked } = setup();
    const [lower, upper] = stacked();
    useEditor.getState().select([lower]);
    pointerDown(ctx(), input({ x: 105, y: 105 }, { target: target(upper) }));
    pointerUp(ctx());
    expect(useEditor.getState().selection).toEqual([upper]);
    expect(findNode(root(), lower)!.transform).toMatchObject({ x: 100, y: 100 });
  });

  it("cycles down through stacked layers with Ctrl-click", () => {
    const { ctx, stacked } = setup();
    const [lower, upper] = stacked();
    const click = (mods: Partial<PointerInput>) => {
      pointerDown(ctx(), input({ x: 105, y: 105 }, { target: target(upper), ...mods }));
      pointerUp(ctx());
      return useEditor.getState().selection;
    };
    expect(click({ ctrlKey: true })).toEqual([upper]);
    expect(click({ metaKey: true })).toEqual([lower]);
    expect(click({ ctrlKey: true })[0]).not.toBe(lower);
  });
});

describe("geometry", () => {
  const box = { x: 0, y: 0, w: 10, h: 10 };
  it("resizes from the top-left without inverting", () => {
    expect(resizeBox(box, "nw", 4, 20)).toEqual({ x: 4, y: 9.5, w: 6, h: 0.5 });
    expect(resizeBox(box, "e", -20, 0)).toEqual({ x: 0, y: 0, w: 0.5, h: 10 });
  });
  it("places handles on corners and edge middles", () => {
    expect(handlePoint(box, "n")).toEqual({ x: 5, y: 0 });
    expect(handlePoint(box, "se")).toEqual({ x: 10, y: 10 });
  });
  it("snaps boxes to the grid with a minimum size", () => {
    expect(snapBox({ x: 0.4, y: 0.6, w: 0.1, h: 3.2 }, 1)).toEqual({ x: 0, y: 1, w: 1, h: 3 });
  });
});
