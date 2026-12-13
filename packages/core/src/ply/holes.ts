import { faceBounds } from "../mechanics/issues";
import type { HoleNode, Node } from "../model/node";
import type { Template } from "../model/template";
import { childrenOf } from "../model/tree";
import { outlinePath } from "../outline";
import { plyStack } from "./stack";

/** Closed outline of a hole in its own coordinates. */
export function holeOutline(hole: HoleNode): string {
  return outlinePath({ width: hole.w, height: hole.h, radius: hole.radius, shape: hole.shape });
}

/**
 * Roots of the pieces a template is cut into: each layer group (or the face
 * of an unlayered template) and each node of a moving part.
 */
export function pieceRoots(template: Template): Set<string> {
  const layers = plyStack(template).map((l) => l.group.id);
  const parts = template.parts.flatMap((p) => p.nodes);
  return new Set([...(layers.length ? layers : [template.face.id]), ...parts]);
}

/** The face's holes by the piece they cut, keyed by the piece root id. */
export function holesByPiece(template: Template): Map<string, HoleNode[]> {
  const roots = pieceRoots(template);
  const out = new Map<string, HoleNode[]>();
  const visit = (node: Node, piece: string) => {
    for (const child of childrenOf(node)) {
      const own = roots.has(child.id) ? child.id : piece;
      if (child.type === "hole") out.set(own, [...(out.get(own) ?? []), child]);
      visit(child, own);
    }
  };
  visit(template.face, template.face.id);
  return out;
}

/** A hole problem: it reaches past the trim, or cuts the bottom layer so nothing is under it. */
export type HoleIssue =
  { kind: "holeOutside"; node: string } | { kind: "holeThroughCard"; node: string };

function isInsideTrim(template: Template, id: string): boolean {
  const b = faceBounds(template.face, id);
  if (!b) return true;
  return b.x >= 0 && b.y >= 0 && b.x + b.w <= template.width && b.y + b.h <= template.height;
}

/** Holes outside the trim box, and holes in the bottom layer of a layered template. */
export function holeIssues(template: Template): HoleIssue[] {
  const byPiece = holesByPiece(template);
  const bottom = plyStack(template)[0]?.group.id;
  const issues: HoleIssue[] = [];
  for (const [piece, holes] of byPiece)
    for (const hole of holes) {
      if (!isInsideTrim(template, hole.id)) issues.push({ kind: "holeOutside", node: hole.id });
      if (piece === bottom) issues.push({ kind: "holeThroughCard", node: hole.id });
    }
  return issues;
}
