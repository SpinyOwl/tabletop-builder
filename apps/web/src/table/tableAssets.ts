import { createContext, useContext } from "react";
import type { Asset } from "@ttb/core";

/**
 * What cells can refer to: the project's pictures (their list, one by id or
 * file name) and the names a column is meant to hold (variants, terrains).
 */
export interface TableAssets {
  images: readonly Asset[];
  find(ref: string): Asset | undefined;
  href(id: string): string | undefined;
  suggestions(columnId: string): readonly string[];
}

const NONE: TableAssets = {
  images: [],
  find: () => undefined,
  href: () => undefined,
  suggestions: () => [],
};
export const TableAssetsContext = createContext<TableAssets>(NONE);

export const useTableAssets = () => useContext(TableAssetsContext);
