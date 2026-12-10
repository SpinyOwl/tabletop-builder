import { newId } from "../model/factory";
import { JointSchema, PartSchema, type Component, type Part } from "../model/component";
import { partBounds } from "./issues";

/** Dial steps a new part gets: 12 detents of 30°. */
const DEFAULT_STEPS = 12;

/** The part that moves this node, if any. */
export function partOf(component: Component, nodeId: string): Part | undefined {
  return component.parts.find((p) => p.nodes.includes(nodeId));
}

/** Whether the ids are exactly the nodes of one part (in any order). */
export function isWholePart(part: Part, ids: readonly string[]): boolean {
  return part.nodes.length === ids.length && ids.every((id) => part.nodes.includes(id));
}

/**
 * Makes face nodes a new part with a dial joint pivoting at their centre.
 * The nodes leave any part they were in; a part left empty goes away. Returns the new part's id.
 */
export function makePart(component: Component, nodeIds: readonly string[], name: string): string {
  for (const p of component.parts) p.nodes = p.nodes.filter((id) => !nodeIds.includes(id));
  for (const p of component.parts.filter((x) => x.nodes.length === 0)) removePart(component, p.id);
  const part = PartSchema.parse({ id: newId("part"), name, nodes: [...nodeIds] });
  component.parts.push(part);
  const b = partBounds(component.face, part);
  const pivot = b ? { x: b.x + b.w / 2, y: b.y + b.h / 2 } : { x: 0, y: 0 };
  component.joints.push(
    JointSchema.parse({
      type: "rotate",
      id: newId("joint"),
      part: part.id,
      pivot,
      steps: DEFAULT_STEPS,
    }),
  );
  return part.id;
}

/** Turns a part back into plain layers: drops it and its joints. */
export function removePart(component: Component, partId: string): void {
  component.parts = component.parts.filter((p) => p.id !== partId);
  component.joints = component.joints.filter((j) => j.part !== partId);
}

/** Changes a part's own fields (name, outline, separate). */
export function updatePart(
  component: Component,
  partId: string,
  patch: Partial<Pick<Part, "name" | "outline" | "separate">>,
): void {
  const part = component.parts.find((p) => p.id === partId);
  if (part) Object.assign(part, patch);
}
