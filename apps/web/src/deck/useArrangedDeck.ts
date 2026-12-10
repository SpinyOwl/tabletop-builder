import { useMemo, useState } from "react";
import type { DeckCard, LocaleRequest, Table } from "@ttb/core";
import { arrangeDeck } from "./arrangeDeck";
import type { RowProblems } from "./cardProblems";
import type { DeckViewPrefs } from "./deckViewPrefs";

/** What the tool bar narrows the cards to; tab state, never saved. */
export interface DeckFilter {
  query: string;
  setQuery(query: string): void;
  onlyProblems: boolean;
  setOnlyProblems(on: boolean): void;
  /** Rows with problems; the filter is offered only when there are some. */
  flagged: number;
}

/** The deck's cards found, filtered, ordered, grouped and stacked for the grid. */
export function useArrangedDeck(
  cards: DeckCard[],
  table: Table | undefined,
  req: LocaleRequest,
  prefs: DeckViewPrefs,
  problems: RowProblems,
) {
  const [query, setQuery] = useState("");
  const [onlyProblems, setOnlyProblems] = useState(false);
  const groups = useMemo(() => {
    const shown = onlyProblems ? cards.filter((card) => problems.has(card.row.id)) : cards;
    return arrangeDeck(shown, table, req, { ...prefs, query });
  }, [cards, table, req, prefs, query, onlyProblems, problems]);
  const filter: DeckFilter = {
    query,
    setQuery,
    onlyProblems,
    setOnlyProblems,
    flagged: problems.size,
  };
  return { filter, groups, tiles: groups.flatMap((g) => g.tiles) };
}
