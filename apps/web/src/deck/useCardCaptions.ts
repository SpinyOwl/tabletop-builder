import { useCallback, useMemo } from "react";
import { rowName, type DeckCard, type LocaleRequest, type Table } from "@ttb/core";

/**
 * Caption of a deck card: the row's name, with the copy number in brackets
 * when the row makes several cards ("Goblin (2)") and copies are not stacked;
 * "#index" for a nameless row.
 */
export function useCardCaptions(
  cards: DeckCard[],
  table: Table | undefined,
  req: LocaleRequest,
  stacked = false,
) {
  const repeated = useMemo(
    () => new Set(cards.filter((c) => c.copy > 1).map((c) => c.row.id)),
    [cards],
  );
  return useCallback(
    (card: DeckCard) => {
      const name = (table && rowName(table, card.row, req)) ?? `#${card.index}`;
      return !stacked && repeated.has(card.row.id) ? `${name} (${card.copy})` : name;
    },
    [repeated, table, req, stacked],
  );
}
