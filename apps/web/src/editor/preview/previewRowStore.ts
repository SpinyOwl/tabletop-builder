import { create } from "zustand";

/** The deck card a component is previewed with; null = the bare template. */
export type PreviewPick = { deck: string; index: number } | null;

interface PreviewRows {
  /** By component id; absent = the bare template, until a deck card is picked. */
  picks: Record<string, PreviewPick>;
  pick(componentId: string, value: PreviewPick): void;
  /** Edits go to the previewed card's overrides instead of the template. */
  cardOnly: boolean;
  setCardOnly(on: boolean): void;
}

/** Editor state, not part of the document: which card each template shows. */
export const usePreviewRows = create<PreviewRows>((set) => ({
  picks: {},
  pick: (componentId, value) => set((s) => ({ picks: { ...s.picks, [componentId]: value } })),
  cardOnly: false,
  setCardOnly: (on) => set({ cardOnly: on }),
}));
