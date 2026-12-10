import { useStore } from "zustand";
import { cloneJson, diffPatches, resolveComponent, type Component } from "@ttb/core";
import { useProjectStore } from "../../state/context";
import type { EditTarget, Recipe } from "./editTarget";

/**
 * Edits of a variant: a recipe runs on the variant as resolved over its
 * base, and only what differs from the base is kept in `patches`.
 */
export function useVariantEdits(component: Component): EditTarget & { base?: Component } {
  const store = useProjectStore();
  const update = useStore(store, (s) => s.update);
  const base = useStore(store, (s) =>
    s.project?.components.find((c) => c.id === component.extends),
  );
  const active = base !== undefined;

  const variantUpdate = (recipe: Recipe) =>
    update((d) => {
      const variant = d.components.find((c) => c.id === component.id);
      const parent = d.components.find((c) => c.id === component.extends);
      if (!variant || !parent) return;
      const inherited = cloneJson(resolveComponent(d, parent));
      const edited: Component = cloneJson(resolveComponent(d, variant));
      recipe({ ...d, components: d.components.map((c) => (c.id === variant.id ? edited : c)) });
      variant.patches = diffPatches(inherited, edited);
    });

  const reset = (nodeId: string) =>
    update((d) => {
      const variant = d.components.find((c) => c.id === component.id);
      if (variant) Reflect.deleteProperty(variant.patches, nodeId);
    });

  return {
    active,
    update: active ? variantUpdate : update,
    reset,
    overrides: active ? component.patches : {},
    ...(base && { base }),
  };
}
