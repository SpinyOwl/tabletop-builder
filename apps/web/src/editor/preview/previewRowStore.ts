import { create } from "zustand";

/** The deck card a template is previewed with; null = the bare template. */
export type PreviewPick = { deck: string; index: number } | null;

interface PreviewRows {
  /** By template id; absent = the bare template, until a deck card is picked. */
  picks: Record<string, PreviewPick>;
  pick(templateId: string, value: PreviewPick): void;
  /** Edits go to the previewed card's overrides instead of the template. */
  cardOnly: boolean;
  setCardOnly(on: boolean): void;
}

/** Editor state, not part of the document: which card each template shows. */
export const usePreviewRows = create<PreviewRows>((set) => ({
  picks: {},
  pick: (templateId, value) => set((s) => ({ picks: { ...s.picks, [templateId]: value } })),
  cardOnly: false,
  setCardOnly: (on) => set({ cardOnly: on }),
}));
