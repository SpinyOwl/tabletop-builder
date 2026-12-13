import { create } from "zustand";
import type { PointRef, PrimitiveKind } from "@ttb/core";

export type ShapeTool = "points" | "pen" | PrimitiveKind | "hand";

/** Where the pen is drawing: the first click (not saved yet) or the contour it extends. */
export type PenState = { start: { x: number; y: number } } | { contour: number } | null;

export interface ShapeEditorState {
  /** The template tab shows the Shape mode instead of its content. */
  active: boolean;
  /** The physical layer whose own outline is edited; null = the template's shape. */
  ply: string | null;
  tool: ShapeTool;
  selection: PointRef[];
  /** Draws the template's face faded under the outline. */
  underlay: boolean;
  pen: PenState;
  /** Sides of the next polygon. */
  sides: number;
  /** Opens or closes the mode; `ply` edits that layer's own outline instead of the template's. */
  setActive(active: boolean, ply?: string | null): void;
  setTool(tool: ShapeTool): void;
  select(refs: PointRef[]): void;
  toggle(ref: PointRef): void;
  setUnderlay(underlay: boolean): void;
  setPen(pen: PenState): void;
  setSides(sides: number): void;
  /** Drops the picked points and the pen's contour: an undo or a rewrite may have renumbered them. */
  forgetPoints(): void;
  reset(): void;
}

export const samePoint = (a: PointRef, b: PointRef) =>
  a.contour === b.contour && a.index === b.index;

const initial = {
  active: false,
  ply: null as string | null,
  tool: "points" as ShapeTool,
  selection: [] as PointRef[],
  underlay: true,
  pen: null as PenState,
  sides: 6,
};

/** UI state of the Shape mode; never saved into the document. */
export const useShapeEditor = create<ShapeEditorState>()((set) => ({
  ...initial,
  setActive: (active, ply = null) =>
    set({ active, ply: active ? ply : null, selection: [], pen: null }),
  setTool: (tool) => set({ tool, pen: null }),
  select: (selection) => set({ selection }),
  toggle: (ref) =>
    set((s) => ({
      selection: s.selection.some((r) => samePoint(r, ref))
        ? s.selection.filter((r) => !samePoint(r, ref))
        : [...s.selection, ref],
    })),
  setUnderlay: (underlay) => set({ underlay }),
  setPen: (pen) => set({ pen }),
  setSides: (sides) => set({ sides }),
  forgetPoints: () => set({ selection: [], pen: null }),
  reset: () => set({ ...initial }),
}));
