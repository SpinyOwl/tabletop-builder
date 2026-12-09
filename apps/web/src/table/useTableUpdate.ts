import { useCallback } from "react";
import { useStore } from "zustand";
import type { Project, Table } from "@ttb/core";
import { useProjectStore } from "../state/context";

export type TableRecipe = (table: Table, project: Project) => void;

/** Edits one table through the project store, so autosave and undo cover them. */
export function useTableUpdate(tableId: string): (recipe: TableRecipe) => void {
  const update = useStore(useProjectStore(), (s) => s.update);
  return useCallback(
    (recipe) =>
      update((draft) => {
        const table = draft.tables.find((t) => t.id === tableId);
        if (table) recipe(table, draft);
      }),
    [update, tableId],
  );
}
