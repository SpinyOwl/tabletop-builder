import { produceWithPatches, type Patch } from "immer";
import { syncOutlineLayers, type Project } from "@ttb/core";

/** One undo step: the patches that make it and the ones that take it back. */
export interface PatchedEdit {
  project: Project;
  patches: Patch[];
  inverse: Patch[];
}

/**
 * Adds what follows from an edit to it: outline layers re-derived on the
 * templates it changed, so a new shape or size moves them in the same undo step.
 */
export function withDerivedEdits(before: Project, edit: PatchedEdit): PatchedEdit {
  const previous = new Map(before.templates.map((t) => [t.id, t]));
  const changed = new Set(
    edit.project.templates.filter((t) => previous.get(t.id) !== t).map((t) => t.id),
  );
  if (changed.size === 0) return edit;
  const [project, patches, inverse] = produceWithPatches(edit.project, (d) => {
    for (const template of d.templates) if (changed.has(template.id)) syncOutlineLayers(template);
  });
  if (patches.length === 0) return edit;
  return {
    project,
    patches: [...edit.patches, ...patches],
    inverse: [...inverse, ...edit.inverse],
  };
}
