import { useEffect, useRef } from "react";
import { create } from "zustand";
import type { PaletteItem } from "./paletteItems";

const none = (): PaletteItem[] => [];

interface EditorCommands {
  /** The open editor's palette items, read each time the palette draws. */
  items: () => PaletteItem[];
  /** Bumped when the editor draws, so an open palette draws again with its latest items. */
  version: number;
}

export const useEditorCommands = create<EditorCommands>(() => ({ items: none, version: 0 }));

/** The open editor's palette items, kept up to date while the palette is open. */
export function useEditorItems(): PaletteItem[] {
  useEditorCommands((s) => s.version);
  return useEditorCommands.getState().items();
}

/** Offers the editor's own commands in the Ctrl+K palette while the calling editor is open. */
export function useOfferCommands(items: () => PaletteItem[]) {
  const latest = useRef(items);
  useEffect(() => {
    latest.current = items;
    useEditorCommands.setState((s) => ({ version: s.version + 1 }));
  });
  useEffect(() => {
    const offered = () => latest.current();
    useEditorCommands.setState({ items: offered });
    return () => {
      if (useEditorCommands.getState().items === offered)
        useEditorCommands.setState({ items: none });
    };
  }, []);
}
