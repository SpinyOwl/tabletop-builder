import { createContext } from "react";

/** Workbench areas an editor can fill: the outline under the tree and the properties sidebar. */
export type SlotName = "outline" | "properties";
export type SlotTargets = Record<SlotName, HTMLElement | null>;

export const SlotsContext = createContext<SlotTargets>({ outline: null, properties: null });
