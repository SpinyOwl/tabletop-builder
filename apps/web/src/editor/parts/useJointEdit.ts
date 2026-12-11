import {
  isWholePart,
  startValue,
  updateJoint,
  type Component,
  type Joint,
  type Part,
  type RotateJoint,
} from "@ttb/core";
import { useProjectStore } from "../../state/context";
import { getComponent } from "../commands";
import { useEditor, type Side } from "../editorStore";

export type JointPatch = Record<string, unknown>;

/** Stops a fresh dial gets when stops are switched on: a half turn. */
const DEFAULT_STOPS = { min: 0, max: 180 };

/** The part whose layers are exactly the selection on the face, if any. */
export function selectedPart(
  component: Component,
  side: Side,
  selection: readonly string[],
): Part | undefined {
  if (side !== "face") return undefined;
  return component.parts.find((p) => isWholePart(p, selection));
}

/** The joint that moves a part, if it moves. */
export function jointOf(component: Component, partId: string): Joint | undefined {
  return component.joints.find((j) => j.part === partId);
}

export const hasStops = (j: RotateJoint): boolean => j.min !== undefined || j.max !== undefined;

/** A steps count as stored: a whole number, at least one. */
export const stepsPatch = (steps: number): JointPatch => ({
  steps: Math.max(1, Math.round(steps)),
});

/** Switches a dial's stops on (a half turn) or off (a free dial). */
export const stopsPatch = (on: boolean): JointPatch =>
  on ? DEFAULT_STOPS : { min: undefined, max: undefined };

/** Where a joint rests before testing: its start, or 0 when the start is read from a card. */
export const restValue = (joint: Joint): number => startValue(joint) ?? 0;

/** A joint value for display, to two decimals. */
export const shownValue = (value: number): number => Math.round(value * 100) / 100;

/** Edits of a part in the project: any change of the component, or a patch of its joint. */
export function useJointEdit(component: Component, partId: string) {
  const store = useProjectStore();
  const edit = (fn: (c: Component) => void) =>
    store.getState().update((d) => fn(getComponent(d, component.id)!));
  const patch = (p: JointPatch) => edit((c) => updateJoint(c, partId, p));
  return { edit, patch };
}

/** The selected part and its joint, when the selection is one moving part. */
export function useSelectedJoint(component: Component): { part: Part; joint: Joint } | undefined {
  const { side, selection } = useEditor();
  const part = selectedPart(component, side, selection);
  const joint = part && jointOf(component, part.id);
  return part && joint ? { part, joint } : undefined;
}

/** The joint's test position on the canvas, else where it rests. */
export function useTestValue(joint: Joint): number {
  return useEditor((s) => s.jointValues[joint.id]) ?? restValue(joint);
}
