import type { KeyboardEvent, ReactNode } from "react";
import type { DeckTile, TileGroup } from "./arrangeDeck";
import { DeckGroup } from "./DeckGroup";
import type { DeckSide } from "./deckViewPrefs";

interface Props {
  groups: TileGroup[];
  /** Show group titles; off when the cards are not grouped. */
  grouped: boolean;
  side: DeckSide;
  label: string;
  onKeyDown(e: KeyboardEvent<HTMLElement>): void;
  tile(tile: DeckTile): ReactNode;
}

const cardCount = (tiles: DeckTile[]) => tiles.reduce((n, tile) => n + tile.copies, 0);

/** The deck's tiles as one list box, split into titled groups when grouped. */
export function DeckGrid({ groups, grouped, side, label, onKeyDown, tile }: Props) {
  const grid = (tiles: DeckTile[]) => (
    <ul className="deck-grid" role="presentation" data-side={side}>
      {tiles.map(tile)}
    </ul>
  );
  return (
    <div role="listbox" aria-label={label} onKeyDown={onKeyDown}>
      {grouped
        ? groups.map((g) => (
            <DeckGroup key={g.label} label={g.label} count={cardCount(g.tiles)}>
              {grid(g.tiles)}
            </DeckGroup>
          ))
        : groups.map((g) => <div key="all">{grid(g.tiles)}</div>)}
    </div>
  );
}
