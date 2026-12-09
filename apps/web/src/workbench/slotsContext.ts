import { createContext } from "react";

/**
 * Workbench areas an editor can fill: the outline under the tree, the
 * properties sidebar and its part of the status bar.
 */
export type SlotName = "outline" | "properties" | "status";
export type SlotTargets = Record<SlotName, HTMLElement | null>;

export const SlotsContext = createContext<SlotTargets>({
  outline: null,
  properties: null,
  status: null,
});
