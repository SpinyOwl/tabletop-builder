import { HOTKEYS, hotkeyAction, scopesOverlap, type HotkeyId } from "./catalog";
import { normalizeChord, type ChordText } from "./chord";
import { keysOf, type KeymapOverrides } from "./keymapStore";

/**
 * The other actions that already answer to `chord` where `id` works: the
 * same scope or one active together with it.
 */
export function conflictsOf(
  overrides: KeymapOverrides,
  id: HotkeyId,
  chord: ChordText,
): HotkeyId[] {
  const action = hotkeyAction(id);
  const wanted = normalizeChord(chord);
  if (!action || !wanted) return [];
  return HOTKEYS.filter(
    (other) =>
      other.id !== id &&
      scopesOverlap(action.scope, other.scope) &&
      keysOf(overrides, other.id).some((k) => normalizeChord(k) === wanted),
  ).map((other) => other.id);
}
