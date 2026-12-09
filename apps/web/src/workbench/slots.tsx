import { use, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { SlotsContext, type SlotName } from "./slotsContext";

/** Renders its children into a workbench area while the calling editor is open. */
export function Slot({ name, children }: { name: SlotName; children: ReactNode }) {
  const target = use(SlotsContext)[name];
  return target ? createPortal(children, target) : null;
}
