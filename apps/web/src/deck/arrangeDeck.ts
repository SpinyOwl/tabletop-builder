import type { Column, DeckCard, LocaleRequest, Row, Table } from "@ttb/core";
import { cellText, compareByColumn } from "../table/cellOrder";

/** How the deck tab lays the cards out; none of it changes the deck or its print order. */
export interface Arrangement {
  /** Text to look for in any cell of the card's row; empty = every card. */
  query: string;
  /** Column id to order by; null = deck order. */
  sortBy: string | null;
  /** Column id to group by; null = one group. */
  groupBy: string | null;
  /** One tile per row with all its copies, instead of one per copy. */
  stacked: boolean;
}

/** One tile of the grid: a card, and how many copies it stands for when stacked. */
export interface DeckTile {
  card: DeckCard;
  copies: number;
}

export interface TileGroup {
  /** The grouping cell's text; "" for empty cells and for the single ungrouped group. */
  label: string;
  tiles: DeckTile[];
}

function matcher(table: Table | undefined, query: string, req: LocaleRequest) {
  const needle = query.trim().toLocaleLowerCase(req.locale);
  if (!needle || !table) return () => true;
  return (row: Row) =>
    table.columns.some((c) => cellText(row, c, req).toLocaleLowerCase(req.locale).includes(needle));
}

function comparer(column: Column | undefined, req: LocaleRequest) {
  if (!column) return (a: DeckCard, b: DeckCard) => a.index - b.index;
  const byColumn = compareByColumn(column, req);
  return (a: DeckCard, b: DeckCard) => byColumn(a.row, b.row) || a.index - b.index;
}

/** Stacked: the first copy of each row stands for all of them. */
function toTiles(cards: DeckCard[], stacked: boolean): DeckTile[] {
  if (!stacked) return cards.map((card) => ({ card, copies: 1 }));
  const copies = new Map<string, number>();
  for (const card of cards) copies.set(card.row.id, (copies.get(card.row.id) ?? 0) + 1);
  return cards
    .filter((c) => c.copy === 1)
    .map((card) => ({ card, copies: copies.get(card.row.id)! }));
}

/**
 * The deck's cards as the tab shows them: filtered by the query, ordered,
 * stacked and split into groups in order of first appearance.
 */
export function arrangeDeck(
  cards: DeckCard[],
  table: Table | undefined,
  req: LocaleRequest,
  view: Arrangement,
): TileGroup[] {
  const column = (id: string | null) => table?.columns.find((c) => c.id === id);
  const matches = matcher(table, view.query, req);
  const ordered = cards.filter((c) => matches(c.row)).sort(comparer(column(view.sortBy), req));
  const tiles = toTiles(ordered, view.stacked);
  const groupColumn = column(view.groupBy);
  if (!groupColumn) return tiles.length ? [{ label: "", tiles }] : [];
  const groups = new Map<string, DeckTile[]>();
  for (const tile of tiles) {
    const label = cellText(tile.card.row, groupColumn, req);
    groups.set(label, [...(groups.get(label) ?? []), tile]);
  }
  return [...groups].map(([label, grouped]) => ({ label, tiles: grouped }));
}
