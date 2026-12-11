import type { Component } from "../model/component";
import type { Project } from "../model/project";
import { newId } from "../model/factory";
import { nextNumberedName } from "../model/tree";
import { cloneJson, withPatches } from "./patches";

/** A component by id, else by name (a deck's variant column may hold either). */
export function findComponent(project: Project, ref: string): Component | undefined {
  return (
    project.components.find((c) => c.id === ref) ?? project.components.find((c) => c.name === ref)
  );
}

/**
 * The component as drawn: a variant takes its base's sides (resolved the same
 * way) with its own patches on top. A missing base or a cycle leaves the
 * variant's own sides.
 */
export function resolveComponent(
  project: Project,
  component: Component,
  seen: ReadonlySet<string> = new Set(),
): Component {
  const base = component.extends && findComponent(project, component.extends);
  if (!base || seen.has(base.id)) return component;
  const resolvedBase = resolveComponent(project, base, new Set([...seen, component.id]));
  const merged = withPatches(resolvedBase, component.patches);
  const sharedBack = component.sharedBack ?? merged.sharedBack;
  return {
    ...merged,
    id: component.id,
    name: component.name,
    extends: component.extends,
    ...(sharedBack ? { sharedBack } : {}),
  };
}

/**
 * A new variant of a component, placed right after it: it inherits
 * everything and stores only its own differences in `patches`.
 */
export function addVariant(project: Project, baseId: string, name: string): Component | undefined {
  const index = project.components.findIndex((c) => c.id === baseId);
  const base = project.components[index];
  if (!base) return undefined;
  const taken = new Set(project.components.map((c) => c.name));
  const variant: Component = {
    ...cloneJson(base),
    id: newId("c"),
    name: taken.has(name) ? nextNumberedName(name, taken) : name,
    extends: base.id,
    patches: {},
    face: { ...cloneJson(base.face), children: [] },
    back: undefined,
    sharedBack: undefined,
  };
  project.components.splice(index + 1, 0, variant);
  return variant;
}
