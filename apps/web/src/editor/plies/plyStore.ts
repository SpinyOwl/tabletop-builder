import { create } from "zustand";

export interface PlyEditorState {
  /** The layer being edited; null = the top layer. */
  active: string | null;
  /** Layers switched off on the canvas (not saved). */
  hidden: string[];
  /** Shows the active layer alone instead of the whole stack. */
  solo: boolean;
  setActive(id: string | null): void;
  toggleHidden(id: string): void;
  setSolo(v: boolean): void;
  reset(): void;
}

const initial = { active: null, hidden: [] as string[], solo: false };

/** Editor view state of physical layers; never saved into the document. */
export const usePlyEditor = create<PlyEditorState>()((set) => ({
  ...initial,
  setActive: (active) => set({ active }),
  toggleHidden: (id) =>
    set((s) => ({
      hidden: s.hidden.includes(id) ? s.hidden.filter((x) => x !== id) : [...s.hidden, id],
    })),
  setSolo: (solo) => set({ solo }),
  reset: () => set({ ...initial }),
}));
