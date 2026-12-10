import type { Component } from "../model/component";
import type { Project } from "../model/project";
import { withPatches } from "./patches";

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
  return { ...merged, id: component.id, name: component.name, extends: component.extends };
}
