import { create } from "zustand";
import { readSetting, writeSetting } from "../app/settings";
import { hotkeyAction, MAX_KEYS_PER_ACTION, type HotkeyId } from "./catalog";
import { normalizeChord, type ChordText } from "./chord";

/** The user's own shortcuts: only the actions they changed; an empty list unbinds. */
export type KeymapOverrides = Partial<Record<HotkeyId, readonly ChordText[]>>;

const SETTING = "keymap";

/** Keeps known, rebindable actions and valid shortcuts; drops anything else. */
export function cleanOverrides(raw: unknown): KeymapOverrides {
  if (!raw || typeof raw !== "object") return {};
  const out: Record<string, ChordText[]> = {};
  for (const [id, keys] of Object.entries(raw)) {
    const action = hotkeyAction(id);
    if (!action || action.fixed || !Array.isArray(keys)) continue;
    const valid = keys
      .map((k) => (typeof k === "string" ? normalizeChord(k) : undefined))
      .filter((k): k is ChordText => !!k);
    out[id] = [...new Set(valid)].slice(0, MAX_KEYS_PER_ACTION);
  }
  return out as KeymapOverrides;
}

function loadOverrides(): KeymapOverrides {
  try {
    return cleanOverrides(JSON.parse(readSetting(SETTING) ?? "{}"));
  } catch {
    return {};
  }
}

/** The shortcuts an action answers to: the user's, else the defaults. */
export function keysOf(overrides: KeymapOverrides, id: HotkeyId): readonly ChordText[] {
  return overrides[id] ?? hotkeyAction(id)?.keys ?? [];
}

function sameKeys(a: readonly ChordText[], b: readonly ChordText[]): boolean {
  return a.length === b.length && a.every((k, i) => k === b[i]);
}

interface KeymapState {
  overrides: KeymapOverrides;
  /** Sets an action's keys; keys equal to the defaults drop the override. */
  setKeys(id: HotkeyId, keys: readonly ChordText[]): void;
  reset(id: HotkeyId): void;
  /** Replaces every override at once, e.g. back to the defaults with `{}`. */
  replaceAll(overrides: KeymapOverrides): void;
}

export const useKeymap = create<KeymapState>()((set, get) => {
  const save = (overrides: KeymapOverrides) => {
    writeSetting(SETTING, JSON.stringify(overrides));
    set({ overrides });
  };
  return {
    overrides: loadOverrides(),
    setKeys: (id, keys) => {
      const action = hotkeyAction(id);
      if (!action || action.fixed) return;
      const { [id]: _old, ...rest } = get().overrides;
      const next = cleanOverrides({ [id]: keys })[id] ?? [];
      save(sameKeys(next, action.keys) ? rest : { ...rest, [id]: next });
    },
    reset: (id) => {
      const { [id]: _gone, ...rest } = get().overrides;
      save(rest);
    },
    replaceAll: (overrides) => save(cleanOverrides(overrides)),
  };
});
