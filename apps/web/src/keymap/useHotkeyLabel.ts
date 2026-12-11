import type { HotkeyId } from "./catalog";
import { chordLabel, isMacPlatform } from "./chord";
import { keysOf, useKeymap } from "./keymapStore";

/** The first current shortcut of an action as people read it, or undefined when it has none. */
export function useHotkeyLabel(id: HotkeyId): string | undefined {
  const first = useKeymap((s) => keysOf(s.overrides, id)[0]);
  return first && chordLabel(first, isMacPlatform());
}
