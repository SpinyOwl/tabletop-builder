import {
  chainFromKeptLoop,
  customShapePath,
  fitTemplateToShape,
  mirrorKeptRegion,
  pathToCustomShape,
  unmirrorShape,
  type Contour,
  type CustomShape,
  type Mirror,
  type PointRef,
  type Template,
} from "@ttb/core";
import { getTemplate } from "../commands";
import { combinePaths, type BooleanOp } from "./booleans";
import { draftShape, editableShape } from "./editableShape";
import type { ShapeDocument } from "./shapeDrag";

const contourPath = (contour: Contour, box: Template) =>
  customShapePath({ kind: "custom", mirror: "none", contours: [contour] }, box);

/** Contours that have a picked point, in their order in the shape. */
export function pickedContours(selection: readonly PointRef[]): number[] {
  return [...new Set(selection.map((r) => r.contour))].sort((a, b) => a - b);
}

/** Writes a new set of contours (and mirror) into the template and refits its box. */
function replaceContours(
  doc: ShapeDocument,
  templateId: string,
  next: Pick<CustomShape, "contours" | "mirror">,
): void {
  doc.update((d) => {
    const shape = draftShape(d, templateId);
    shape.contours = next.contours;
    shape.mirror = next.mirror;
    fitTemplateToShape(getTemplate(d, templateId)!);
  });
}

/**
 * Combines the picked contours into new ones: the first picked contour with
 * the others. Mirror copies are written out first. False when it gives nothing.
 */
export async function combineContours(
  doc: ShapeDocument,
  template: Template,
  input: { op: BooleanOp; contours: readonly number[] },
): Promise<boolean> {
  const full = unmirrorShape(editableShape(template), template);
  const picked = input.contours.map((i) => full.contours[i]).filter((c) => !!c);
  const combined = pathToCustomShape(
    await combinePaths(
      input.op,
      picked.map((c) => contourPath(c, template)),
    ),
  );
  if (!combined) return false;
  const kept = full.contours.filter((_, i) => !input.contours.includes(i));
  replaceContours(doc, template.id, {
    mirror: "none",
    contours: [...kept, ...combined.contours],
  });
  return true;
}

/** Each contour cut to the part the mirror keeps, as a chain; undefined if one can't be. */
async function mirroredChains(
  full: CustomShape,
  mirror: Exclude<Mirror, "none">,
  box: Template,
): Promise<Contour[] | undefined> {
  const region = mirrorKeptRegion(mirror, box);
  const chains: Contour[] = [];
  for (const contour of full.contours) {
    const kept = pathToCustomShape(
      await combinePaths("intersect", [contourPath(contour, box), region]),
    );
    const loop = kept?.contours.length === 1 ? kept.contours[0]!.points : undefined;
    const chain = loop && chainFromKeptLoop(loop, mirror, box);
    if (!chain) return undefined;
    chains.push({ points: chain });
  }
  return chains;
}

/**
 * Turns a mirror on or off. Turning it on keeps the left/top part of every
 * contour; false (nothing changed) when a contour does not cross the axis.
 */
export async function changeMirror(
  doc: ShapeDocument,
  template: Template,
  mirror: Mirror,
): Promise<boolean> {
  const full = unmirrorShape(editableShape(template), template);
  if (mirror === "none") {
    replaceContours(doc, template.id, full);
    return true;
  }
  const chains = await mirroredChains(full, mirror, template);
  if (!chains) return false;
  replaceContours(doc, template.id, { mirror, contours: chains });
  return true;
}
