import { useStore } from "zustand";
import { cloneJson, diffPatches, resolveTemplate, type Template } from "@ttb/core";
import { useProjectStore } from "../../state/context";
import type { EditTarget, Recipe } from "./editTarget";

/**
 * Edits of a variant: a recipe runs on the variant as resolved over its
 * base, and only what differs from the base is kept in `patches`.
 */
export function useVariantEdits(template: Template): EditTarget & { base?: Template } {
  const store = useProjectStore();
  const update = useStore(store, (s) => s.update);
  const base = useStore(store, (s) => s.project?.templates.find((c) => c.id === template.extends));
  const active = base !== undefined;

  const variantUpdate = (recipe: Recipe) =>
    update((d) => {
      const variant = d.templates.find((c) => c.id === template.id);
      const parent = d.templates.find((c) => c.id === template.extends);
      if (!variant || !parent) return;
      const inherited = cloneJson(resolveTemplate(d, parent));
      const edited: Template = cloneJson(resolveTemplate(d, variant));
      recipe({ ...d, templates: d.templates.map((c) => (c.id === variant.id ? edited : c)) });
      variant.patches = diffPatches(inherited, edited);
    });

  const reset = (nodeId: string) =>
    update((d) => {
      const variant = d.templates.find((c) => c.id === template.id);
      if (variant) Reflect.deleteProperty(variant.patches, nodeId);
    });

  return {
    active,
    update: active ? variantUpdate : update,
    reset,
    overrides: active ? template.patches : {},
    ...(base && { base }),
  };
}
