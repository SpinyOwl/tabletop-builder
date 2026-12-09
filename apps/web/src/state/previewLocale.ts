import { create } from "zustand";

interface PreviewLocale {
  /** Language picked for previews and tables; not part of the document. */
  chosen: string | null;
  choose(code: string): void;
}

/** Shared by every tab, so switching the language in one shows it in all. */
export const usePreviewLocale = create<PreviewLocale>((set) => ({
  chosen: null,
  choose: (code) => set({ chosen: code }),
}));
