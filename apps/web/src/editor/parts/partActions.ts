import { makePart, nextNumberedName, type Component, type Project } from "@ttb/core";
import { getComponent, groupNodes, topLevelOnly } from "../commands";

/**
 * Makes the selected face layers one part: several layers are grouped first,
 * so a part is always one layer in the tree. Returns the ids to select.
 */
export function makePartFromSelection(
  project: Project,
  componentId: string,
  selection: string[],
  baseName: string,
): string[] {
  const c = getComponent(project, componentId);
  if (!c || selection.length === 0) return selection;
  const top = topLevelOnly(c.face, selection);
  const id = top.length > 1 ? groupNodes(c, "face", top) : top[0];
  if (!id) return selection;
  const taken = new Set(c.parts.map((p) => p.name));
  makePart(c, [id], taken.has(baseName) ? nextNumberedName(baseName, taken) : baseName);
  return [id];
}

/** Short motion label of a part: its joint type. */
export function jointKind(c: Component, partId: string): "rotate" | "slide" | "none" {
  return c.joints.find((j) => j.part === partId)?.type ?? "none";
}

/** "3" is stored as a number, anything else (e.g. "{{Health}}") as a template. */
export function parseStart(text: string): number | string | undefined {
  const trimmed = text.trim();
  if (!trimmed) return undefined;
  const n = Number(trimmed);
  return Number.isFinite(n) ? n : trimmed;
}
