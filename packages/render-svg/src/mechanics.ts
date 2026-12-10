import {
  childrenOf,
  fastenerHole,
  jointPose,
  snapValue,
  type Component,
  type GroupNode,
  type Node,
  type Pose,
} from "@ttb/core";
import { resolveTemplate, type RenderContext } from "./context";
import { h, num, type SvgEl } from "./el";

/**
 * What a moving-parts card shows: assembled with each joint at a value
 * (editor, Play), the base without its separate parts (print), or one part
 * alone (the parts sheet).
 */
export type MechanicsMode =
  | {
      kind: "assembled";
      values: Readonly<Record<string, number>>;
      /** Editor only: draws the base at this opacity so parts under it show. */
      fadeBase?: number | undefined;
    }
  | { kind: "base" }
  | { kind: "part"; part: string };

/** Per-node instructions for one render, built once from the component. */
export interface MechanicsView {
  /** Nodes not drawn in this mode. */
  hidden: ReadonlySet<string>;
  /** Extra transform (the joint pose, in the node's parent coordinates). */
  poses: ReadonlyMap<string, string>;
  /** Pivot marks drawn on top of the face. */
  marks: SvgEl | null;
  /** Base layers drawn faded, with their opacity. */
  faded?: { ids: ReadonlySet<string>; opacity: number } | undefined;
}

const HAIRLINE = 0.2;
const NO_HOLE_CROSS = 1.5;

/** Offset of each node's parent from the face origin (ancestor translations). */
function parentOffsets(face: GroupNode): Map<string, { x: number; y: number }> {
  const out = new Map<string, { x: number; y: number }>();
  const visit = (node: Node, x: number, y: number) => {
    for (const child of childrenOf(node)) {
      out.set(child.id, { x, y });
      visit(child, x + child.transform.x, y + child.transform.y);
    }
  };
  visit(face, face.transform.x, face.transform.y);
  return out;
}

function subtreeIds(node: Node, into: Set<string>): Set<string> {
  into.add(node.id);
  for (const child of childrenOf(node)) subtreeIds(child, into);
  return into;
}

/** Ids of the given nodes, everything inside them and every group around them. */
function keptIds(face: GroupNode, ids: ReadonlySet<string>): Set<string> {
  const kept = new Set<string>();
  const visit = (node: Node, trail: string[]) => {
    if (ids.has(node.id)) {
      trail.forEach((id) => kept.add(id));
      subtreeIds(node, kept);
      return;
    }
    for (const child of childrenOf(node)) visit(child, [...trail, node.id]);
  };
  visit(face, []);
  return kept;
}

function allIds(face: GroupNode): Set<string> {
  return subtreeIds(face, new Set());
}

function poseIn(pose: Pose, offset: { x: number; y: number }): string {
  if (pose.type === "translate") return `translate(${num(pose.dx)} ${num(pose.dy)})`;
  return `rotate(${num(pose.angle)} ${num(pose.cx - offset.x)} ${num(pose.cy - offset.y)})`;
}

/** A pose that moves nothing needs no transform. */
const isRest = (pose: Pose) =>
  pose.type === "rotate" ? pose.angle % 360 === 0 : pose.dx === 0 && pose.dy === 0;

function assembledPoses(component: Component, values: Readonly<Record<string, number>>) {
  const offsets = parentOffsets(component.face);
  const poses = new Map<string, string>();
  for (const joint of component.joints) {
    const part = component.parts.find((p) => p.id === joint.part);
    const pose = jointPose(joint, values[joint.id] ?? 0);
    if (isRest(pose)) continue;
    for (const id of part?.nodes ?? [])
      poses.set(id, poseIn(pose, offsets.get(id) ?? { x: 0, y: 0 }));
  }
  return poses;
}

/** Hole (or a cross for "none") at the pivot of every rotate joint of the given parts. */
function pivotMarks(component: Component, parts: ReadonlySet<string>): SvgEl | null {
  const marks = component.joints.flatMap((joint) => {
    if (joint.type !== "rotate" || !parts.has(joint.part)) return [];
    const { x, y } = joint.pivot;
    const d = fastenerHole(joint.fastener);
    if (d > 0) {
      return [
        h("circle", {
          cx: x,
          cy: y,
          r: d / 2,
          fill: "#fff",
          stroke: "#000",
          "stroke-width": HAIRLINE,
        }),
      ];
    }
    const c = NO_HOLE_CROSS;
    return [
      h("path", {
        d: `M${num(x - c)} ${num(y)}h${num(2 * c)}M${num(x)} ${num(y - c)}v${num(2 * c)}`,
        stroke: "#000",
        "stroke-width": HAIRLINE,
      }),
    ];
  });
  return marks.length ? h("g", { "data-pivot-marks": "true" }, ...marks) : null;
}

const separateParts = (component: Component) => component.parts.filter((p) => p.separate);

/** Nodes of the given parts and everything inside them (not the groups around them). */
function partSubtrees(face: GroupNode, parts: readonly { nodes: string[] }[]): Set<string> {
  const ids = new Set(parts.flatMap((p) => p.nodes));
  const out = new Set<string>();
  const visit = (node: Node) => {
    if (ids.has(node.id)) subtreeIds(node, out);
    else childrenOf(node).forEach(visit);
  };
  visit(face);
  return out;
}

/** Top-level face layers that are no part and hold none. */
function baseLayers(component: Component): Set<string> {
  const inParts = keptIds(component.face, new Set(component.parts.flatMap((p) => p.nodes)));
  return new Set(component.face.children.map((c) => c.id).filter((id) => !inParts.has(id)));
}

/** Builds the per-node instructions of a mode; undefined when the card has no parts. */
export function mechanicsView(
  component: Component,
  mode: MechanicsMode,
): MechanicsView | undefined {
  if (!component.parts.length) return undefined;
  if (mode.kind === "assembled") {
    const poses = assembledPoses(component, mode.values);
    const faded =
      mode.fadeBase === undefined
        ? undefined
        : { ids: baseLayers(component), opacity: mode.fadeBase };
    return { hidden: new Set(), poses, marks: null, faded };
  }
  if (mode.kind === "base") {
    const parts = separateParts(component);
    const marks = pivotMarks(component, new Set(parts.map((p) => p.id)));
    return { hidden: partSubtrees(component.face, parts), poses: new Map(), marks };
  }
  const part = component.parts.find((p) => p.id === mode.part);
  const kept = keptIds(component.face, new Set(part?.nodes ?? []));
  const hidden = new Set([...allIds(component.face)].filter((id) => !kept.has(id)));
  return { hidden, poses: new Map(), marks: pivotMarks(component, new Set(part ? [part.id] : [])) };
}

/** A joint's start step on this card: its number, or its template filled from the card's fields. */
function startOnCard(joint: Component["joints"][number], ctx: RenderContext): number {
  const { start } = joint;
  if (start === undefined) return 0;
  const value = typeof start === "number" ? start : Number(resolveTemplate(start, ctx).trim());
  return Number.isFinite(value) ? snapValue(joint, value) : 0;
}

/**
 * The mode a card is drawn in when the caller names none: assembled with
 * each joint at its start value, e.g. a dial showing the hero's {{Health}}.
 */
export function cardMechanics(component: Component, ctx: RenderContext): MechanicsMode | undefined {
  if (!component.joints.length) return undefined;
  const values = Object.fromEntries(component.joints.map((j) => [j.id, startOnCard(j, ctx)]));
  return { kind: "assembled", values };
}
