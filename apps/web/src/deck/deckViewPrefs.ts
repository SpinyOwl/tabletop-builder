import { useCallback, useState } from "react";
import { readSetting, writeSetting } from "../app/settings";

/** Which side of every card the deck tab shows. */
export type DeckSide = "face" | "back" | "both";

/** How the deck tab looks; kept per deck in this browser, never in the project. */
export interface DeckViewPrefs {
  side: DeckSide;
  /** Width of one card in CSS pixels. */
  size: number;
  /** One tile per row with its copies stacked. */
  stacked: boolean;
  /** Column ids to order and group by; null = deck order / no groups. */
  sortBy: string | null;
  groupBy: string | null;
}

export const CARD_SIZE = { min: 96, max: 300, step: 12 } as const;

export const DEFAULT_PREFS: DeckViewPrefs = {
  side: "face",
  size: 150,
  stacked: true,
  sortBy: null,
  groupBy: null,
};

const SIDES: readonly DeckSide[] = ["face", "back", "both"];

export function clampSize(size: number): number {
  return Math.min(CARD_SIZE.max, Math.max(CARD_SIZE.min, Math.round(size)));
}

/** Stored prefs, with anything missing or broken replaced by the defaults. */
export function parsePrefs(raw: string | null): DeckViewPrefs {
  let stored: Partial<Record<keyof DeckViewPrefs, unknown>> = {};
  try {
    stored = raw ? (JSON.parse(raw) as typeof stored) : {};
  } catch {
    stored = {};
  }
  const side = SIDES.find((s) => s === stored.side) ?? DEFAULT_PREFS.side;
  const size = typeof stored.size === "number" ? clampSize(stored.size) : DEFAULT_PREFS.size;
  const stacked = typeof stored.stacked === "boolean" ? stored.stacked : DEFAULT_PREFS.stacked;
  const columnId = (v: unknown) => (typeof v === "string" ? v : null);
  return {
    side,
    size,
    stacked,
    sortBy: columnId(stored.sortBy),
    groupBy: columnId(stored.groupBy),
  };
}

const keyOf = (deckId: string) => `deck-view:${deckId}`;

/** The deck tab's view settings and a setter that remembers them. */
export function useDeckViewPrefs(deckId: string) {
  const [prefs, setPrefs] = useState(() => parsePrefs(readSetting(keyOf(deckId))));
  const update = useCallback(
    (patch: Partial<DeckViewPrefs>) =>
      setPrefs((current) => {
        const next = { ...current, ...patch };
        writeSetting(keyOf(deckId), JSON.stringify(next));
        return next;
      }),
    [deckId],
  );
  return [prefs, update] as const;
}
