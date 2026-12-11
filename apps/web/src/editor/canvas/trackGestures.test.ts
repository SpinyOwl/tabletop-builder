import { beforeEach, describe, expect, it, vi } from "vitest";
import { createNode, createProject, type Project, type TrackNode } from "@ttb/core";
import { produce } from "immer";
import { sideRoot } from "../commands";
import { useEditor } from "../editorStore";
import { pointerDown, pointerMove, pointerUp, type Drag, type PointerContext } from "./pointer";

function setup() {
  const track = createNode({
    type: "track",
    w: 40,
    h: 40,
    size: 10,
    path: "custom",
    d: "M0 0 L40 0",
    count: 5,
    transform: { x: 10, y: 10, rotate: 0, scaleX: 1, scaleY: 1 },
  }) as TrackNode;
  let project: Project = produce(createProject("Score", "deck"), (d) => {
    sideRoot(d.components[0]!, "face")!.children = [track];
  });
  let drag: Drag | null = null;
  const commit = vi.fn();
  const ctx = (): PointerContext => ({
    root: sideRoot(project.components[0]!, "face")!,
    component: project.components[0]!,
    componentId: project.components[0]!.id,
    editor: useEditor.getState(),
    spaceHeld: false,
    drag,
    setDrag: (d) => (drag = d),
    update: (recipe) => (project = produce(project, recipe)),
    begin: vi.fn(),
    commit,
    onPlaceImage: vi.fn(),
  });
  const saved = () => sideRoot(project.components[0]!, "face")!.children[0] as TrackNode;
  useEditor.getState().select([track.id]);
  return { ctx, saved, commit, id: track.id };
}

const el = (attrs: Record<string, string>) => {
  const e = document.createElementNS("http://www.w3.org/2000/svg", "rect");
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  return e;
};
const at = (x: number, y: number, target: Element | null = null) => ({
  p: { x, y },
  ...{
    clientX: 0,
    clientY: 0,
    button: 0,
    detail: 1,
    shiftKey: false,
    altKey: false,
    ctrlKey: false,
    metaKey: false,
    target,
  },
});

beforeEach(() => useEditor.getState().reset());

describe("track gestures", () => {
  it("drags a point of a custom path in the track's own coordinates", () => {
    const { ctx, saved, commit } = setup();
    pointerDown(ctx(), at(50, 10, el({ "data-track-point": "0:to" })));
    pointerMove(ctx(), at(45, 30));
    pointerUp(ctx());
    expect(saved().d).toBe("M0 0 L35 20");
    expect(commit).toHaveBeenCalledOnce();
  });

  it("opens the clicked space of a selected track", () => {
    const { ctx, id } = setup();
    pointerDown(ctx(), at(31, 11, el({ "data-node-id": id })));
    pointerUp(ctx());
    expect(useEditor.getState().activeSpace).toEqual({ trackId: id, index: 2 });
    pointerDown(ctx(), at(31, 40, el({ "data-node-id": id })));
    expect(useEditor.getState().activeSpace).toBeNull();
  });
});
