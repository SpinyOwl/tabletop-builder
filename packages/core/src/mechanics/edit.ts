import { newId } from "../model/factory";
import { JointSchema, PartSchema, type Template, type Joint, type Part } from "../model/template";
import { partBounds } from "./issues";

/** Dial steps a new part gets: 12 detents of 30°. */
const DEFAULT_STEPS = 12;
const SLIDE_STEPS = 5;
const SLIDE_TRAVEL = 30;

/** The part that moves this node, if any. */
export function partOf(template: Template, nodeId: string): Part | undefined {
  return template.parts.find((p) => p.nodes.includes(nodeId));
}

/** Whether the ids are exactly the nodes of one part (in any order). */
export function isWholePart(part: Part, ids: readonly string[]): boolean {
  return part.nodes.length === ids.length && ids.every((id) => part.nodes.includes(id));
}

/**
 * Makes face nodes a new part with a dial joint pivoting at their centre.
 * The nodes leave any part they were in; a part left empty goes away. Returns the new part's id.
 */
export function makePart(template: Template, nodeIds: readonly string[], name: string): string {
  for (const p of template.parts) p.nodes = p.nodes.filter((id) => !nodeIds.includes(id));
  for (const p of template.parts.filter((x) => x.nodes.length === 0)) removePart(template, p.id);
  const part = PartSchema.parse({ id: newId("part"), name, nodes: [...nodeIds] });
  template.parts.push(part);
  const b = partBounds(template.face, part);
  const pivot = b ? { x: b.x + b.w / 2, y: b.y + b.h / 2 } : { x: 0, y: 0 };
  template.joints.push(defaultJoint(part.id, "rotate", pivot));
  return part.id;
}

/** A fresh joint of a type: a 12-step dial at `at`, or a 5-step slide 30 mm to the left. */
export function defaultJoint(
  partId: string,
  type: Joint["type"],
  at: { x: number; y: number },
): Joint {
  return type === "rotate"
    ? JointSchema.parse({ type, id: newId("joint"), part: partId, pivot: at, steps: DEFAULT_STEPS })
    : JointSchema.parse({
        type,
        id: newId("joint"),
        part: partId,
        from: { x: 0, y: 0 },
        to: { x: -SLIDE_TRAVEL, y: 0 },
        steps: SLIDE_STEPS,
      });
}

/** Switches a part's motion between rotate and slide, keeping its start value. */
export function setJointType(template: Template, partId: string, type: Joint["type"]): void {
  const i = template.joints.findIndex((j) => j.part === partId);
  const old = template.joints[i];
  if (old?.type === type) return;
  const part = template.parts.find((p) => p.id === partId);
  const b = part && partBounds(template.face, part);
  const joint = defaultJoint(
    partId,
    type,
    b ? { x: b.x + b.w / 2, y: b.y + b.h / 2 } : { x: 0, y: 0 },
  );
  if (old?.start !== undefined) joint.start = old.start;
  if (i >= 0) template.joints[i] = joint;
  else template.joints.push(joint);
}

/** Merges fields into a part's joint (pivot, steps, stops, fastener, start…). */
export function updateJoint(
  template: Template,
  partId: string,
  patch: Record<string, unknown>,
): void {
  const joint = template.joints.find((j) => j.part === partId);
  if (!joint) return;
  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined) Reflect.deleteProperty(joint, key);
    else Object.assign(joint, { [key]: value });
  }
}

/** Leaves a part fixed in place: drops its joint. */
export function clearJoint(template: Template, partId: string): void {
  template.joints = template.joints.filter((j) => j.part !== partId);
}

/** Turns a part back into plain layers: drops it and its joints. */
export function removePart(template: Template, partId: string): void {
  template.parts = template.parts.filter((p) => p.id !== partId);
  template.joints = template.joints.filter((j) => j.part !== partId);
}

/** Changes a part's own fields (name, outline, separate). */
export function updatePart(
  template: Template,
  partId: string,
  patch: Partial<Pick<Part, "name" | "outline" | "separate">>,
): void {
  const part = template.parts.find((p) => p.id === partId);
  if (part) Object.assign(part, patch);
}
