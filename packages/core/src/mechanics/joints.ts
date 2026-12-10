import type { Point } from "../model/common";
import type { Joint, RotateJoint, SlideJoint } from "../model/component";

/**
 * Joint values are counted in steps. A joint without steps moves freely and
 * counts in degrees (rotate) or millimetres (slide). A dial turns
 * counter-clockwise as its value grows, so numbers laid clockwise around it
 * (a ring repeater) pass under a fixed window in order: value 3 shows "3".
 */

/** Where a part sits for a joint value: an SVG-style rotation or a shift. */
export type Pose =
  | { type: "rotate"; angle: number; cx: number; cy: number }
  | { type: "translate"; dx: number; dy: number };

const FULL_TURN = 360;

const hasStops = (j: RotateJoint): boolean => j.min !== undefined || j.max !== undefined;

/** Degrees a rotate joint may cover: its stops, else a full turn. */
function rotateSpan(j: RotateJoint): number {
  return hasStops(j) ? (j.max ?? FULL_TURN) - (j.min ?? 0) : FULL_TURN;
}

function slideLength(j: SlideJoint): number {
  return Math.hypot(j.to.x - j.from.x, j.to.y - j.from.y);
}

/** Degrees (rotate) or millimetres (slide) of one step. */
export function stepSize(joint: Joint): number {
  const span = joint.type === "rotate" ? rotateSpan(joint) : slideLength(joint);
  return joint.steps ? span / joint.steps : 1;
}

/** Highest value; a free dial without stops has none (it wraps around). */
export function maxValue(joint: Joint): number | undefined {
  if (joint.type === "rotate" && !hasStops(joint)) return undefined;
  const span = joint.type === "rotate" ? rotateSpan(joint) : slideLength(joint);
  return span / stepSize(joint);
}

/** Keeps a value in range: wraps a free dial, clamps everything else. */
export function clampValue(joint: Joint, value: number): number {
  const max = maxValue(joint);
  if (max !== undefined) return Math.min(max, Math.max(0, value));
  const turn = FULL_TURN / stepSize(joint);
  const wrapped = value % turn;
  return wrapped < 0 ? wrapped + turn : wrapped;
}

/** Nearest detent (when the joint has steps), kept in range. */
export function snapValue(joint: Joint, value: number): number {
  return clampValue(joint, joint.steps ? Math.round(value) : value);
}

/** Part placement for a value. */
export function jointPose(joint: Joint, value: number): Pose {
  const v = clampValue(joint, value);
  if (joint.type === "rotate") {
    const angle = -((joint.min ?? 0) + v * stepSize(joint));
    return { type: "rotate", angle, cx: joint.pivot.x, cy: joint.pivot.y };
  }
  const length = slideLength(joint);
  const t = length > 0 ? (v * stepSize(joint)) / length : 0;
  return {
    type: "translate",
    dx: (joint.to.x - joint.from.x) * t,
    dy: (joint.to.y - joint.from.y) * t,
  };
}

/** SVG transform attribute for a pose. */
export function poseTransform(pose: Pose): string {
  return pose.type === "rotate"
    ? `rotate(${pose.angle} ${pose.cx} ${pose.cy})`
    : `translate(${pose.dx} ${pose.dy})`;
}

/** Signed degrees from `a` to `b` around `c`, in (-180, 180]. */
function turnBetween(c: Point, a: Point, b: Point): number {
  const deg =
    (Math.atan2(b.y - c.y, b.x - c.x) - Math.atan2(a.y - c.y, a.x - c.x)) * (180 / Math.PI);
  return ((((deg + 180) % FULL_TURN) + FULL_TURN) % FULL_TURN) - 180;
}

/**
 * Value after dragging the part from `start` to `current` (card mm), not
 * snapped: rotate follows the angle around the pivot, slide the pointer's
 * projection on the travel.
 */
export function valueFromDrag(
  joint: Joint,
  startValue: number,
  start: Point,
  current: Point,
): number {
  if (joint.type === "rotate") {
    return clampValue(
      joint,
      startValue - turnBetween(joint.pivot, start, current) / stepSize(joint),
    );
  }
  const length = slideLength(joint);
  if (length === 0) return startValue;
  const ux = (joint.to.x - joint.from.x) / length;
  const uy = (joint.to.y - joint.from.y) / length;
  const along = (current.x - start.x) * ux + (current.y - start.y) * uy;
  return clampValue(joint, startValue + along / stepSize(joint));
}
