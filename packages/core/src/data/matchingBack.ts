import type { Template } from "../model/template";
import { createTemplate, createGroup } from "../model/factory";
import type { Project } from "../model/project";
import { nextNumberedName } from "../model/tree";
import { background } from "../presets/presetNodes";
import { cloneJson } from "./patches";
import { resolveTemplate } from "./variants";

/** Fill of a new back: a calm dark slate that prints well on any stock. */
const BACK_FILL = "#3b4656";

/**
 * A new back that fits `templateId` (same kind, size, outline, corner and
 * margins) with a background over the bleed, placed right after it and
 * linked as its shared back.
 */
export function addMatchingBack(
  project: Project,
  templateId: string,
  name: string,
): Template | undefined {
  const index = project.templates.findIndex((c) => c.id === templateId);
  const owner = project.templates[index];
  if (!owner) return undefined;
  const face = resolveTemplate(project, owner);
  const taken = new Set(project.templates.map((c) => c.name));
  const back = createTemplate("card", {
    name: taken.has(name) ? nextNumberedName(name, taken) : name,
    folder: owner.folder,
    width: face.width,
    height: face.height,
    radius: face.radius,
    shape: cloneJson(face.shape),
    bleed: face.bleed,
    safe: face.safe,
    face: createGroup([background(face.width, face.height, BACK_FILL, face.bleed)], "Face"),
  });
  project.templates.splice(index + 1, 0, back);
  delete owner.back;
  owner.sharedBack = back.id;
  return back;
}
