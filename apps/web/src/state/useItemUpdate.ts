import { useCallback } from "react";
import { useStore } from "zustand";
import type { Project } from "@ttb/core";
import { useProjectStore } from "./context";

type ListKey = "tables" | "decks" | "printProfiles" | "markups" | "stylesheets";
type ItemOf<K extends ListKey> = Project[K][number];
export type ItemRecipe<K extends ListKey> = (item: ItemOf<K>, project: Project) => void;

/** Edits one table, deck, print profile, markup or stylesheet through the project store, so autosave and undo cover it. */
export function useItemUpdate<K extends ListKey>(
  list: K,
  id: string,
): (recipe: ItemRecipe<K>) => void {
  const update = useStore(useProjectStore(), (s) => s.update);
  return useCallback(
    (recipe) =>
      update((draft) => {
        const items: ItemOf<K>[] = draft[list];
        const item = items.find((x) => x.id === id);
        if (item) recipe(item, draft);
      }),
    [update, list, id],
  );
}
