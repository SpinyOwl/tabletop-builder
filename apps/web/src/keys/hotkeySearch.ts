import type { HotkeyAction } from "../keymap/catalog";

/** How a row reads: the action's name and its keys as shown. */
export interface HotkeyText {
  name: string;
  keys: readonly string[];
}

/**
 * Actions whose name contains every word of the query, or whose key reads as
 * the query ("ctrl+k", "f5").
 */
export function matchHotkeys<A extends HotkeyAction>(
  actions: readonly A[],
  query: string,
  textOf: (action: A) => HotkeyText,
): A[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...actions];
  const words = q.split(/\s+/);
  return actions.filter((action) => {
    const { name, keys } = textOf(action);
    const lower = name.toLowerCase();
    return words.every((w) => lower.includes(w)) || keys.some((k) => k.toLowerCase() === q);
  });
}
