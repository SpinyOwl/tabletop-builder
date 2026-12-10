import { useItemUpdate, type ItemRecipe } from "../state/useItemUpdate";

export type TableRecipe = ItemRecipe<"tables">;

/** Edits one table through the project store, so autosave and undo cover them. */
export function useTableUpdate(tableId: string): (recipe: TableRecipe) => void {
  return useItemUpdate("tables", tableId);
}
