import type { Template } from "../model/template";
import { holeIssues, type HoleIssue } from "./holes";
import { plyOf, plyStack } from "./stack";

/** Something wrong with a template's physical layers. */
export type PlyIssue =
  /** A top-level face element outside every layer of a layered template. */
  | { kind: "strayElement"; node: string }
  /** A layer whose group is gone from the face. */
  | { kind: "plyWithoutGroup"; ply: string }
  /** A part whose elements sit on different layers, so it can't be cut as one piece. */
  | { kind: "partAcrossPlies"; part: string }
  /** A layer with nothing on it. */
  | { kind: "emptyPly"; ply: string }
  /** The bottom printed layer is film: the back would show through. */
  | { kind: "backOnFilm"; ply: string }
  | HoleIssue;

/** The back printed on clear film shows through the face. */
function backIssues(template: Template): PlyIssue[] {
  const back = plyStack(template).find((l) => l.ply.print !== "none")?.ply;
  const hasBack = Boolean(template.back?.children.length || template.sharedBack);
  return back?.material === "film" && hasBack ? [{ kind: "backOnFilm", ply: back.id }] : [];
}

/** The layer and hole problems of a template. */
export function plyIssues(template: Template): PlyIssue[] {
  return [...layerIssues(template), ...holeIssues(template)];
}

/** Problems of the layers themselves; none for an unlayered template. */
function layerIssues(template: Template): PlyIssue[] {
  if (!template.plies.length) return [];
  const stack = plyStack(template);
  const groups = new Set(stack.map((l) => l.group.id));
  const issues: PlyIssue[] = [];
  for (const child of template.face.children)
    if (!groups.has(child.id)) issues.push({ kind: "strayElement", node: child.id });
  for (const ply of template.plies)
    if (!stack.some((l) => l.ply.id === ply.id))
      issues.push({ kind: "plyWithoutGroup", ply: ply.id });
  for (const l of stack)
    if (!l.group.children.length) issues.push({ kind: "emptyPly", ply: l.ply.id });
  for (const part of template.parts) {
    const plies = new Set(part.nodes.map((id) => plyOf(template, id)?.id));
    if (plies.size > 1) issues.push({ kind: "partAcrossPlies", part: part.id });
  }
  issues.push(...backIssues(template));
  return issues;
}
