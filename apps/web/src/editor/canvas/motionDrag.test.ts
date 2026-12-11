import { afterEach, describe, expect, it, vi } from "vitest";
import { createNode, createProject, JointSchema, makePart, type Joint } from "@ttb/core";
import { sideRoot } from "../commands";
import { useEditor } from "../editorStore";
import { dragMotion, followPointer, startMotion, type MotionDrag } from "./motionDrag";
import type { Drag, PointerContext, PointerInput } from "./pointer";

afterEach(() => useEditor.getState().reset());

const dial = JointSchema.parse({
  type: "rotate",
  id: "j",
  part: "p",
  pivot: { x: 0, y: 0 },
  steps: 12,
});
const slide = JointSchema.parse({
  type: "slide",
  id: "j",
  part: "p",
  from: { x: 0, y: 0 },
  to: { x: -30, y: 0 },
  steps: 5,
});
const drag = (joint: Joint, from = { x: 0, y: -10 }): MotionDrag => ({
  kind: "motion",
  joint,
  from,
  value: 0,
});

describe("followPointer", () => {
  it("turns a dial by the pointer's angle: a quarter turn counter-clockwise is 3 of 12 steps", () => {
    const next = followPointer(drag(dial), { x: -10, y: 0 });
    expect(next.step).toBe(3);
    expect(next.drag.from).toEqual({ x: -10, y: 0 });
  });

  it("wraps a free dial and snaps to the nearest step", () => {
    expect(followPointer(drag(dial), { x: 10, y: -17 }).step).toBe(11);
  });

  it("clamps a dial with stops to its range", () => {
    const stopped = { ...dial, min: 0, max: 90 } as Joint;
    expect(followPointer(drag(stopped), { x: 10, y: 0 }).step).toBe(0);
  });

  it("slides by the pointer projected on the travel, kept between its ends", () => {
    expect(followPointer(drag(slide, { x: 0, y: 0 }), { x: -13, y: 40 }).step).toBe(2);
    expect(followPointer(drag(slide, { x: 0, y: 0 }), { x: 20, y: 0 }).step).toBe(0);
    expect(followPointer(drag(slide, { x: 0, y: 0 }), { x: -99, y: 0 }).step).toBe(5);
  });
});

function setup() {
  const project = createProject("P", "deck");
  const component = project.components[0]!;
  const root = sideRoot(component, "face")!;
  const disc = createNode({ type: "ellipse", w: 20, h: 20 });
  root.children.push(disc);
  makePart(component, [disc.id], "Disc");
  let current: Drag | null = null;
  const update = vi.fn();
  const ctx = (): PointerContext => ({
    root,
    component,
    componentId: component.id,
    editor: useEditor.getState(),
    spaceHeld: false,
    drag: current,
    setDrag: (d) => (current = d),
    update,
    begin: vi.fn(),
    commit: vi.fn(),
    onPlaceImage: vi.fn(),
  });
  const press = (p: { x: number; y: number }): PointerInput => ({
    p,
    clientX: 0,
    clientY: 0,
    button: 0,
    detail: 1,
    shiftKey: false,
    altKey: false,
    ctrlKey: false,
    metaKey: false,
    target: null,
  });
  useEditor.getState().select([disc.id]);
  return { ctx, press, update, joint: component.joints[0]!, drag: () => current };
}

describe("motion gesture", () => {
  it("starts only with the test on and the press on the part", () => {
    const { ctx, press } = setup();
    expect(startMotion(ctx(), press({ x: 10, y: 1 }))).toBe(false);
    useEditor.getState().setMotionTest(true);
    expect(startMotion(ctx(), press({ x: 50, y: 50 }))).toBe(false);
    expect(startMotion(ctx(), press({ x: 10, y: 1 }))).toBe(true);
  });

  it("turns the dial by steps around its pivot and writes the test position only", () => {
    const { ctx, press, update, joint, drag } = setup();
    useEditor.getState().setMotionTest(true);
    startMotion(ctx(), press({ x: 10, y: 0 }));
    dragMotion(ctx(), drag() as MotionDrag, press({ x: 0, y: 10 }));
    expect(useEditor.getState().jointValues[joint.id]).toBe(3);
    expect(update).not.toHaveBeenCalled();
  });
});
