import { useStore } from "zustand";
import { cloneJson, diffPatches, resolveComponent, type Component } from "@ttb/core";
import { useProjectStore } from "../../state/context";
import type { EditTarget, Recipe } from "./editTarget";
import { usePreviewRows } from "./previewRowStore";
import type { PreviewCard } from "./usePreviewCard";

/**
 * Where editor changes go. Normally the template; in "this card only" mode
 * a recipe runs on a copy of the previewed card, and the difference from the
 * template is stored as that card's overrides in its deck.
 */
export function useCardEdits(componentId: string, preview: PreviewCard): EditTarget {
  const store = useProjectStore();
  const update = useStore(store, (s) => s.update);
  const cardOnly = usePreviewRows((s) => s.cardOnly);
  const { card, deck } = preview;
  const active = cardOnly && card !== undefined && deck !== undefined;

  const cardUpdate = (recipe: Recipe) =>
    update((d) => {
      const template = d.components.find((c) => c.id === componentId);
      const target = d.decks.find((x) => x.id === deck!.id);
      if (!template || !target) return;
      const plain = cloneJson(resolveComponent(d, template));
      const edited: Component = cloneJson(card!.component);
      recipe({ ...d, components: d.components.map((c) => (c.id === componentId ? edited : c)) });
      const patches = diffPatches(plain, edited);
      if (Object.keys(patches).length) target.overrides[card!.row.id] = patches;
      else Reflect.deleteProperty(target.overrides, card!.row.id);
    });

  const reset = (nodeId: string) =>
    update((d) => {
      const target = d.decks.find((x) => x.id === deck?.id);
      const own = card && target?.overrides[card.row.id];
      if (!own) return;
      Reflect.deleteProperty(own, nodeId);
      if (Object.keys(own).length === 0) Reflect.deleteProperty(target.overrides, card.row.id);
    });

  const overrides = (active && deck!.overrides[card!.row.id]) || {};
  return { active, update: active ? cardUpdate : update, reset, overrides };
}
