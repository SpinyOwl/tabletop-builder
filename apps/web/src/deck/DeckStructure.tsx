import type { DeckCard } from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { StructureList } from "../workbench/structure/StructureList";
import type { DeckTile } from "./arrangeDeck";

/** Brings a card's tile into view and focuses it. */
function showCard(index: number) {
  const tile = document.querySelector<HTMLElement>(`.deck-scroll [data-index="${index}"]`);
  tile?.scrollIntoView({ block: "nearest" });
  tile?.focus();
}

/** A deck tab's structure: its cards as the grid shows them (filtered, ordered, stacked). */
export function DeckStructure({
  tiles,
  captionOf,
  isChosen,
  onSelect,
}: {
  tiles: readonly DeckTile[];
  captionOf(card: DeckCard): string;
  isChosen(card: DeckCard): boolean;
  onSelect(index: number): void;
}) {
  const { t } = useI18n();
  return (
    <StructureList
      title={t("structure.cards")}
      empty={t("structure.noCards")}
      items={tiles.map(({ card, copies }) => ({
        key: `${card.row.id}:${card.copy}`,
        label: captionOf(card),
        hint: copies > 1 ? `×${copies}` : undefined,
        selected: isChosen(card),
        onPick: () => {
          onSelect(card.index);
          showCard(card.index);
        },
      }))}
    />
  );
}
