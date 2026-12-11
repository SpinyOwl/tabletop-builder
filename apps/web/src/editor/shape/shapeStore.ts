import { create } from "zustand";
import type { PointRef } from "@ttb/core";

export type ShapeTool = "points" | "hand";

export interface ShapeEditorState {
  /** The template tab shows the Shape mode instead of its content. */
  active: boolean;
  tool: ShapeTool;
  selection: PointRef[];
  /** Draws the template's face faded under the outline. */
  underlay: boolean;
  setActive(active: boolean): void;
  setTool(tool: ShapeTool): void;
  select(refs: PointRef[]): void;
  toggle(ref: PointRef): void;
  setUnderlay(underlay: boolean): void;
  reset(): void;
}

export const samePoint = (a: PointRef, b: PointRef) =>
  a.contour === b.contour && a.index === b.index;

const initial = {
  active: false,
  tool: "points" as ShapeTool,
  selection: [] as PointRef[],
  underlay: true,
};

/** UI state of the Shape mode; never saved into the document. */
export const useShapeEditor = create<ShapeEditorState>()((set) => ({
  ...initial,
  setActive: (active) => set({ active, selection: [] }),
  setTool: (tool) => set({ tool }),
  select: (selection) => set({ selection }),
  toggle: (ref) =>
    set((s) => ({
      selection: s.selection.some((r) => samePoint(r, ref))
        ? s.selection.filter((r) => !samePoint(r, ref))
        : [...s.selection, ref],
    })),
  setUnderlay: (underlay) => set({ underlay }),
  reset: () => set({ ...initial }),
}));
