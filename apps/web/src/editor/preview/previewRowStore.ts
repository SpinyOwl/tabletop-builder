import { create } from "zustand";

/** The deck card a component is previewed with; null = the bare template. */
export type PreviewPick = { deck: string; index: number } | null;

interface PreviewRows {
  /** By component id; absent = the first card of the first deck that uses it. */
  picks: Record<string, PreviewPick>;
  pick(componentId: string, value: PreviewPick): void;
}

/** Editor state, not part of the document: which card each template shows. */
export const usePreviewRows = create<PreviewRows>((set) => ({
  picks: {},
  pick: (componentId, value) => set((s) => ({ picks: { ...s.picks, [componentId]: value } })),
}));
