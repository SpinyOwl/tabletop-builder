import { snapValue, valueFromDrag } from "@ttb/core";
import { jointOf, restValue, selectedPart } from "../parts/useJointEdit";
import type { Pt } from "./geometry";
import { hitChain, type Drag, type PointerContext, type PointerInput } from "./pointer";
import { onSelection } from "./stack";

export type MotionDrag = Extract<Drag, { kind: "motion" }>;

/**
 * Follows the pointer from the last point to `at`: the unsnapped value it
 * reaches (kept, so slow drags add up) and the step the part shows.
 */
export function followPointer(drag: MotionDrag, at: Pt): { drag: MotionDrag; step: number } {
  const value = valueFromDrag(drag.joint, drag.value, drag.from, at);
  return { drag: { ...drag, from: at, value }, step: snapValue(drag.joint, value) };
}

/** With the motion test on, a press on the selected moving part moves it by its joint. */
export function startMotion(ctx: PointerContext, e: PointerInput): boolean {
  const { editor, component, root } = ctx;
  if (!editor.motionTest || editor.tool !== "select") return false;
  const part = selectedPart(component, editor.side, editor.selection);
  const joint = part && jointOf(component, part.id);
  if (!part || !joint) return false;
  const onPart =
    hitChain(e.target).some((id) => part.nodes.includes(id)) ||
    onSelection(root, editor.selection, e.p);
  if (!onPart) return false;
  const value = editor.jointValues[joint.id] ?? restValue(joint);
  ctx.setDrag({ kind: "motion", joint, from: e.p, value });
  return true;
}

/** Moves the part's test position only: the project and its undo history stay as they are. */
export function dragMotion(ctx: PointerContext, drag: MotionDrag, e: PointerInput): void {
  const next = followPointer(drag, e.p);
  ctx.setDrag(next.drag);
  ctx.editor.setJointValue(drag.joint.id, next.step);
}
