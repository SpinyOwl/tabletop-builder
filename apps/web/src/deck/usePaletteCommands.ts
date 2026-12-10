import type { DeckCard } from "@ttb/core";
import {
  Copy,
  Hand,
  ImageDown,
  Maximize2,
  Minus,
  Plus,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";
import { useI18n } from "../i18n/useI18n";
import { useOfferCommands } from "../workbench/editorCommands";
import type { PaletteItem } from "../workbench/paletteItems";
import type { CardAction, CardActionId } from "./deckCardActions";
import type { DeckFilter } from "./useArrangedDeck";

/** Card actions the palette offers for the selected card, with their icons. */
const CARD_COMMANDS: Partial<Record<CardActionId, LucideIcon>> = {
  copyMore: Plus,
  copyLess: Minus,
  duplicate: Copy,
  png: ImageDown,
};

interface PaletteContext {
  /** The large view: the cards it pages through, in view order, and how to open one. */
  viewer: { cards: readonly DeckCard[]; open(index: number): void };
  chosen: DeckCard | undefined;
  filter: DeckFilter;
  actionsOf(card: DeckCard): CardAction[];
  captionOf(card: DeckCard): string;
  /** «Deal a hand». */
  hand: { show(): void };
}

/**
 * The deck tab's Ctrl+K commands: open a card found by name, the selected
 * card's actions, «deal a hand» and the "only cards with problems" filter.
 */
export function usePaletteCommands(context: PaletteContext) {
  const { t } = useI18n();
  useOfferCommands((): PaletteItem[] => {
    const { viewer, chosen, filter, actionsOf, captionOf, hand } = context;
    const openCard = (card: DeckCard): PaletteItem => ({
      key: `card:${card.index}`,
      label: captionOf(card),
      group: "cards",
      icon: Maximize2,
      hint: t("deck.cardNumber", { index: card.index }),
      run: () => viewer.open(card.index),
    });
    const cardCommands = chosen
      ? actionsOf(chosen).flatMap((action): PaletteItem[] => {
          const icon = CARD_COMMANDS[action.id];
          if (!icon) return [];
          const label = t("deck.cardCommand", { action: action.label, card: captionOf(chosen) });
          const key = `deck:${action.id}`;
          const run = () => void action.run();
          return [{ key, label, group: "commands", icon, hint: action.hint, run }];
        })
      : [];
    return [
      {
        key: "deck:open",
        label: t("deck.openCard"),
        group: "commands",
        icon: Maximize2,
        next: {
          placeholder: t("deck.openCardPlaceholder"),
          items: () => viewer.cards.map(openCard),
        },
      },
      ...cardCommands,
      ...(viewer.cards.length > 0
        ? [
            {
              key: "deck:deal",
              label: t("deck.dealHand"),
              group: "commands" as const,
              icon: Hand,
              run: hand.show,
            },
          ]
        : []),
      ...(filter.flagged > 0 || filter.onlyProblems
        ? [
            {
              key: "deck:problems",
              label: t(filter.onlyProblems ? "deck.showAllCards" : "deck.showOnlyProblems"),
              group: "commands" as const,
              icon: TriangleAlert,
              run: () => filter.setOnlyProblems(!filter.onlyProblems),
            },
          ]
        : []),
    ];
  });
}
