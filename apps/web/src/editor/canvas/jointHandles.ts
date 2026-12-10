import { maxValue, stepSize, type Joint, type Rect, type RotateJoint } from "@ttb/core";
import type { Pt } from "./geometry";

export type JointHandleKey = "pivot" | "from" | "to";

export interface JointHandle {
  key: JointHandleKey;
  at: Pt;
}

/** A dragged pivot within this many screen pixels of the part's centre lands on it. */
export const CENTRE_SNAP_PX = 6;
/** Pivots and slide ends otherwise snap to this grid, in mm. */
const GRID_MM = 0.5;
/** Ticks sit this far outside the part, in mm, and are this long. */
const TICK_GAP_MM = 2;
const TICK_LEN_MM = 2;
/** At most this many ticks are drawn, so a smooth or fine joint stays readable. */
const MAX_TICKS = 72;

const centreOf = (b: Rect): Pt => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });
const roundTo = (v: number) => Math.round(v / GRID_MM) * GRID_MM;

/** Where a joint's handles are drawn: the pivot, or both slide ends around the part's centre. */
export function jointHandles(joint: Joint, part: Rect): JointHandle[] {
  if (joint.type === "rotate") return [{ key: "pivot", at: joint.pivot }];
  const c = centreOf(part);
  return [
    { key: "from", at: { x: c.x + joint.from.x, y: c.y + joint.from.y } },
    { key: "to", at: { x: c.x + joint.to.x, y: c.y + joint.to.y } },
  ];
}

/** The joint fields a handle dragged to `p` sets; `px` is one screen pixel in mm. */
export function dragHandle(key: JointHandleKey, p: Pt, part: Rect, px: number): Record<string, Pt> {
  const c = centreOf(part);
  if (key === "pivot") {
    const near = Math.hypot(p.x - c.x, p.y - c.y) <= CENTRE_SNAP_PX * px;
    return { pivot: near ? c : { x: roundTo(p.x), y: roundTo(p.y) } };
  }
  return { [key]: { x: roundTo(p.x - c.x), y: roundTo(p.y - c.y) } };
}

/** Ring radius for a dial's ticks: just outside the part's farthest corner from the pivot. */
export function tickRadius(joint: RotateJoint, part: Rect): number {
  const xs = [part.x, part.x + part.w];
  const ys = [part.y, part.y + part.h];
  const far = Math.max(
    ...xs.flatMap((x) => ys.map((y) => Math.hypot(x - joint.pivot.x, y - joint.pivot.y))),
  );
  return far + TICK_GAP_MM;
}

/** Point at `deg` (0 = up, growing clockwise on screen) on a circle around `c`. */
function polar(c: Pt, r: number, deg: number): Pt {
  const a = (deg * Math.PI) / 180;
  return { x: c.x + r * Math.sin(a), y: c.y - r * Math.cos(a) };
}

/**
 * Ticks where the part's top points at each step. The dial turns
 * counter-clockwise as its value grows, so step k sits at -(min + k·step).
 */
export function dialTicks(joint: RotateJoint, r: number): string {
  if (!joint.steps) return "";
  const count = Math.min(maxValue(joint) ?? joint.steps, MAX_TICKS);
  const step = stepSize(joint);
  const base = joint.min ?? 0;
  const ticks: string[] = [];
  for (let k = 0; k <= count; k++) {
    const deg = -(base + k * step);
    const a = polar(joint.pivot, r, deg);
    const b = polar(joint.pivot, r + TICK_LEN_MM, deg);
    ticks.push(`M${fmt(a.x)} ${fmt(a.y)}L${fmt(b.x)} ${fmt(b.y)}`);
  }
  return ticks.join("");
}

/** Arc over the dial's allowed range, or "" for a free dial. */
export function stopsArc(joint: RotateJoint, r: number): string {
  if (joint.min === undefined && joint.max === undefined) return "";
  const from = -(joint.min ?? 0);
  const to = -(joint.max ?? 360);
  const a = polar(joint.pivot, r, from);
  const b = polar(joint.pivot, r, to);
  const large = Math.abs(to - from) > 180 ? 1 : 0;
  // Counter-clockwise on screen (sweep 0), the way the dial turns as its value grows.
  return `M${fmt(a.x)} ${fmt(a.y)}A${fmt(r)} ${fmt(r)} 0 ${large} 0 ${fmt(b.x)} ${fmt(b.y)}`;
}

/** Ticks across the slide track at each step, from the `from` end to the `to` end. */
export function slideTicks(from: Pt, to: Pt, steps: number | undefined): string {
  const n = Math.min(steps ?? 1, MAX_TICKS);
  const len = Math.hypot(to.x - from.x, to.y - from.y) || 1;
  const nx = (-(to.y - from.y) / len) * (TICK_LEN_MM / 2);
  const ny = ((to.x - from.x) / len) * (TICK_LEN_MM / 2);
  const ticks: string[] = [];
  for (let k = 0; k <= n; k++) {
    const x = from.x + ((to.x - from.x) * k) / n;
    const y = from.y + ((to.y - from.y) * k) / n;
    ticks.push(`M${fmt(x - nx)} ${fmt(y - ny)}L${fmt(x + nx)} ${fmt(y + ny)}`);
  }
  return ticks.join("");
}

const fmt = (v: number) => String(Math.round(v * 1000) / 1000);
