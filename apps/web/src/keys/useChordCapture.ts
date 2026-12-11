import { useEffect, useRef } from "react";
import { chordFromEvent, isMacPlatform, type ChordText } from "../keymap/chord";

/**
 * While `active`, takes the next shortcut pressed anywhere before the app's
 * own shortcuts see it. Esc cancels.
 */
export function useChordCapture(
  active: boolean,
  onChord: (chord: ChordText) => void,
  onCancel: () => void,
) {
  const latest = useRef({ onChord, onCancel });
  useEffect(() => {
    latest.current = { onChord, onCancel };
  });
  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.key === "Escape") return latest.current.onCancel();
      const chord = chordFromEvent(e, isMacPlatform());
      if (chord) latest.current.onChord(chord);
    };
    window.addEventListener("keydown", onKey, { capture: true });
    return () => window.removeEventListener("keydown", onKey, { capture: true });
  }, [active]);
}
