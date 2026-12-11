import type { Template } from "../model/template";
import type { Project } from "../model/project";
import { newId } from "../model/factory";
import { nextNumberedName } from "../model/tree";
import { cloneJson, withPatches } from "./patches";

/** A template by id, else by name (a deck's variant column may hold either). */
export function findTemplate(project: Project, ref: string): Template | undefined {
  return (
    project.templates.find((c) => c.id === ref) ?? project.templates.find((c) => c.name === ref)
  );
}

/**
 * The template as drawn: a variant takes its base's sides (resolved the same
 * way) with its own patches on top. A missing base or a cycle leaves the
 * variant's own sides.
 */
export function resolveTemplate(
  project: Project,
  template: Template,
  seen: ReadonlySet<string> = new Set(),
): Template {
  const base = template.extends && findTemplate(project, template.extends);
  if (!base || seen.has(base.id)) return template;
  const resolvedBase = resolveTemplate(project, base, new Set([...seen, template.id]));
  const merged = withPatches(resolvedBase, template.patches);
  const sharedBack = template.sharedBack ?? merged.sharedBack;
  return {
    ...merged,
    id: template.id,
    name: template.name,
    extends: template.extends,
    ...(sharedBack ? { sharedBack } : {}),
  };
}

/**
 * A new variant of a template, placed right after it: it inherits
 * everything and stores only its own differences in `patches`.
 */
export function addVariant(project: Project, baseId: string, name: string): Template | undefined {
  const index = project.templates.findIndex((c) => c.id === baseId);
  const base = project.templates[index];
  if (!base) return undefined;
  const taken = new Set(project.templates.map((c) => c.name));
  const variant: Template = {
    ...cloneJson(base),
    id: newId("c"),
    name: taken.has(name) ? nextNumberedName(name, taken) : name,
    extends: base.id,
    patches: {},
    face: { ...cloneJson(base.face), children: [] },
    back: undefined,
    sharedBack: undefined,
  };
  project.templates.splice(index + 1, 0, variant);
  return variant;
}
