import { createContext, useContext } from "react";
import type { Asset } from "@ttb/core";

/** The project's pictures, for image cells: their list, and one by id or file name. */
export interface TableAssets {
  images: readonly Asset[];
  find(ref: string): Asset | undefined;
  href(id: string): string | undefined;
}

const NONE: TableAssets = { images: [], find: () => undefined, href: () => undefined };
export const TableAssetsContext = createContext<TableAssets>(NONE);

export const useTableAssets = () => useContext(TableAssetsContext);
