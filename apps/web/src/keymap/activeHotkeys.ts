import { create } from "zustand";
import type { HotkeyId } from "./catalog";

interface ActiveHotkeysState {
  /** How many mounted listeners handle each action. */
  counts: Partial<Record<HotkeyId, number>>;
  add(ids: readonly HotkeyId[]): void;
  remove(ids: readonly HotkeyId[]): void;
}

const bump = (counts: ActiveHotkeysState["counts"], ids: readonly HotkeyId[], by: number) => {
  const next = new Map(Object.entries(counts) as [HotkeyId, number][]);
  for (const id of ids) next.set(id, (next.get(id) ?? 0) + by);
  return Object.fromEntries([...next].filter(([, n]) => n > 0)) as ActiveHotkeysState["counts"];
};

/** The actions the screen answers to right now, for the cheat sheet. */
export const useActiveHotkeys = create<ActiveHotkeysState>()((set) => ({
  counts: {},
  add: (ids) => set((s) => ({ counts: bump(s.counts, ids, 1) })),
  remove: (ids) => set((s) => ({ counts: bump(s.counts, ids, -1) })),
}));
