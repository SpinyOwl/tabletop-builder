import type { HotkeyId } from "./catalog";
import { chordLabel, isMacPlatform } from "./chord";
import { keysOf, useKeymap } from "./keymapStore";

/** The first current shortcut of an action as people read it, or undefined when it has none. */
export function useHotkeyLabel(id: HotkeyId): string | undefined {
  const first = useKeymap((s) => keysOf(s.overrides, id)[0]);
  return first && chordLabel(first, isMacPlatform());
}

/** A tooltip with the action's current key after it: "Rectangle (R)". */
export function useHotkeyHint(text: string, id: HotkeyId): string {
  const key = useHotkeyLabel(id);
  return key ? `${text} (${key})` : text;
}

/** Reads any action's first current key, e.g. for menu hints built in a loop. */
export function useHotkeyLabels(): (id: HotkeyId) => string | undefined {
  const overrides = useKeymap((s) => s.overrides);
  const mac = isMacPlatform();
  return (id) => {
    const first = keysOf(overrides, id)[0];
    return first && chordLabel(first, mac);
  };
}
