import { nodeBounds, unionBounds, type Rect } from "../geometry";
import type { Point } from "../model/common";
import type { Component, Part } from "../model/component";
import type { GroupNode, Node } from "../model/node";
import { childrenOf, findNode, walk } from "../model/tree";

/** Something about a component's moving parts that won't work on the table. */
export type MechanicsIssue =
  | { kind: "missingPartNode"; part: string; node: string }
  | { kind: "jointWithoutPart"; joint: string }
  | { kind: "partWithoutJoint"; part: string }
  | { kind: "pivotOutsidePart"; joint: string }
  | { kind: "windowOverNothing"; node: string };

/**
 * Bounds of a node in face coordinates. Ancestors add their offset; their
 * rotation and scale are ignored, which is enough for these checks.
 */
export function faceBounds(face: GroupNode, id: string): Rect | undefined {
  const visit = (node: Node, dx: number, dy: number): Rect | undefined => {
    for (const child of childrenOf(node)) {
      if (child.id === id) {
        const b = nodeBounds(child);
        return { ...b, x: b.x + dx, y: b.y + dy };
      }
      const found = visit(child, dx + child.transform.x, dy + child.transform.y);
      if (found) return found;
    }
    return undefined;
  };
  return visit(face, face.transform.x, face.transform.y);
}

/** Face-coordinate bounds of everything a part draws. */
export function partBounds(face: GroupNode, part: Part): Rect | undefined {
  const rects = part.nodes.flatMap((id) => faceBounds(face, id) ?? []);
  return rects.length ? unionBounds(rects) : undefined;
}

const contains = (r: Rect, p: Point) =>
  p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
const overlaps = (a: Rect, b: Rect) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/** Ids of nodes used as "subtract" masks: the windows cut into the card. */
export function windowNodes(face: GroupNode): string[] {
  const ids: string[] = [];
  walk(face, (n) => {
    if (n.mask && n.maskMode === "subtract") ids.push(n.mask);
  });
  return [...new Set(ids)];
}

function partIssues(component: Component): MechanicsIssue[] {
  const jointParts = new Set(component.joints.map((j) => j.part));
  return component.parts.flatMap((part): MechanicsIssue[] => [
    ...part.nodes
      .filter((node) => !findNode(component.face, node))
      .map((node): MechanicsIssue => ({ kind: "missingPartNode", part: part.id, node })),
    ...(jointParts.has(part.id) ? [] : [{ kind: "partWithoutJoint" as const, part: part.id }]),
  ]);
}

function jointIssues(component: Component): MechanicsIssue[] {
  return component.joints.flatMap((joint): MechanicsIssue[] => {
    const part = component.parts.find((p) => p.id === joint.part);
    if (!part) return [{ kind: "jointWithoutPart", joint: joint.id }];
    const bounds = partBounds(component.face, part);
    if (joint.type === "rotate" && bounds && !contains(bounds, joint.pivot)) {
      return [{ kind: "pivotOutsidePart", joint: joint.id }];
    }
    return [];
  });
}

function windowIssues(component: Component): MechanicsIssue[] {
  if (!component.parts.length) return [];
  const parts = component.parts.flatMap((p) => partBounds(component.face, p) ?? []);
  return windowNodes(component.face)
    .filter((id) => {
      const b = faceBounds(component.face, id);
      return b !== undefined && !parts.some((p) => overlaps(p, b));
    })
    .map((node): MechanicsIssue => ({ kind: "windowOverNothing", node }));
}

/** Every moving-parts problem of a component, for the problems list. */
export function mechanicsIssues(component: Component): MechanicsIssue[] {
  return [...partIssues(component), ...jointIssues(component), ...windowIssues(component)];
}
