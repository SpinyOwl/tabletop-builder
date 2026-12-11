import { create } from "zustand";
import type { ActiveCell } from "./grid/brush";

export type Tool =
  "select" | "rect" | "ellipse" | "text" | "image" | "hand" | "brush" | "cellEraser" | "cellLabel";
export type Side = "face" | "back";
export interface ActiveSpace {
  trackId: string;
  index: number;
}
/** What a brush press does: paint the footprint, fill the area, or pick the cell's terrain. */
export type BrushMode = "paint" | "fill" | "pick";
/** Brush footprint: the cell, then one or two rings around it. */
export type BrushSize = 1 | 2 | 3;
/** Which sides the canvas shows; in "both" the edited one is `side`. */
export type SideView = Side | "both";

export interface EditorState {
  selection: string[];
  tool: Tool;
  side: Side;
  sideView: SideView;
  /** Screen pixels per millimetre. */
  zoom: number;
  /** Top-left of the viewport in mm. */
  pan: { x: number; y: number };
  snap: number;
  showGuides: boolean;
  /** Terrain id the map brush paints with, "off" to remove cells, "" for the first terrain. */
  brush: string;
  /** Mode of the map brush and the cell eraser; Alt and Shift override it while held. */
  brushMode: BrushMode;
  brushSize: BrushSize;
  /** Moved nodes land on the centre of the map cell beneath them. */
  snapToCells: boolean;
  /** The map cell edited in the inspector, picked with the label tool. */
  activeCell: ActiveCell | null;
  /** The track space edited in the inspector, picked by clicking a selected track. */
  activeSpace: ActiveSpace | null;
  /** Test positions of the component's joints, by joint id (not saved). */
  jointValues: Record<string, number>;
  /** Dragging a selected part on the canvas moves it by its joint instead of moving its layers. */
  motionTest: boolean;
  /** Draws the base faded so parts under it show. */
  showHiddenParts: boolean;
  /** Face drawn as the printed base with the separate parts laid out under it. */
  exploded: boolean;
  select(ids: string[]): void;
  toggle(id: string): void;
  setTool(tool: Tool): void;
  setSide(side: Side): void;
  setSideView(view: SideView): void;
  setView(zoom: number, pan: { x: number; y: number }): void;
  setSnap(step: number): void;
  setShowGuides(v: boolean): void;
  setBrush(brush: string): void;
  setBrushMode(mode: BrushMode): void;
  setBrushSize(size: BrushSize): void;
  setSnapToCells(v: boolean): void;
  setActiveCell(cell: ActiveCell | null): void;
  setActiveSpace(space: ActiveSpace | null): void;
  setJointValue(id: string, value: number): void;
  setMotionTest(v: boolean): void;
  setShowHiddenParts(v: boolean): void;
  setExploded(v: boolean): void;
  reset(): void;
}

export const MIN_ZOOM = 0.5;
export const MAX_ZOOM = 60;

const initial = {
  selection: [] as string[],
  tool: "select" as Tool,
  side: "face" as Side,
  sideView: "both" as SideView,
  zoom: 0,
  pan: { x: 0, y: 0 },
  snap: 0.5,
  showGuides: true,
  brush: "",
  brushMode: "paint" as BrushMode,
  brushSize: 1 as BrushSize,
  snapToCells: false,
  activeCell: null as ActiveCell | null,
  activeSpace: null as ActiveSpace | null,
  jointValues: {} as Record<string, number>,
  motionTest: false,
  showHiddenParts: true,
  exploded: false,
};

/** UI state of the editor; never saved into the document. */
export const useEditor = create<EditorState>()((set) => ({
  ...initial,
  select: (ids) => set({ selection: ids }),
  toggle: (id) =>
    set((s) => ({
      selection: s.selection.includes(id)
        ? s.selection.filter((x) => x !== id)
        : [...s.selection, id],
    })),
  setTool: (tool) => set({ tool }),
  setSide: (side) => set((s) => (s.side === side ? {} : { side, selection: [] })),
  setSideView: (sideView) =>
    set((s) =>
      sideView === "both" || sideView === s.side
        ? { sideView }
        : { sideView, side: sideView, selection: [] },
    ),
  setView: (zoom, pan) => set({ zoom: Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom)), pan }),
  setSnap: (snap) => set({ snap }),
  setShowGuides: (showGuides) => set({ showGuides }),
  setBrush: (brush) => set({ brush }),
  setBrushMode: (brushMode) => set({ brushMode }),
  setBrushSize: (brushSize) => set({ brushSize }),
  setSnapToCells: (snapToCells) => set({ snapToCells }),
  setActiveCell: (activeCell) => set({ activeCell }),
  setActiveSpace: (activeSpace) => set({ activeSpace }),
  setJointValue: (id, value) => set((s) => ({ jointValues: { ...s.jointValues, [id]: value } })),
  setMotionTest: (motionTest) => set({ motionTest }),
  setShowHiddenParts: (showHiddenParts) => set({ showHiddenParts }),
  setExploded: (exploded) => set({ exploded }),
  reset: () => set({ ...initial }),
}));
