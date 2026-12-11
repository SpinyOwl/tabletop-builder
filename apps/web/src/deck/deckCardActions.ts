import { useNavigate } from "react-router";
import { addRow, type Deck, type DeckCard, type Project, type Table } from "@ttb/core";
import { usePreviewRows } from "../editor/preview/previewRowStore";
import { playPath } from "../play/playState";
import { useI18n } from "../i18n/useI18n";
import type { HotkeyId } from "../keymap/catalog";
import { useHotkeyLabels } from "../keymap/useHotkeyLabel";
import { usePlatform } from "../platform/context";
import { useTableUpdate } from "../table/useTableUpdate";
import type { MenuEntry } from "../ui/MenuButton";
import type { DeckScope } from "./CardFace";
import type { RowCopies } from "./useRowCopies";

export type CardActionId =
  | "open"
  | "play"
  | "edit"
  | "editCard"
  | "row"
  | "copyMore"
  | "copyLess"
  | "remove"
  | "duplicate"
  | "png";

/** Copy count actions, shown as a stepper where there is room for one. */
export const COPY_ACTIONS: readonly CardActionId[] = ["copyMore", "copyLess"];

export interface CardAction extends MenuEntry {
  id: CardActionId;
}

export interface CardContext {
  project: Project;
  deck: Deck;
  /** Every card of the deck, in deck order. */
  cards: readonly DeckCard[];
  table: Table | undefined;
  scope: DeckScope;
  captionOf(card: DeckCard): string;
  copies: RowCopies;
  openLarge(index: number): void;
}

/**
 * 1-based place of the card among the deck's cards of its template, the way
 * the editor's preview chip counts them.
 */
export function previewIndex(cards: readonly DeckCard[], card: DeckCard): number {
  return cards.filter((c) => c.component.id === card.component.id && c.index <= card.index).length;
}

/** Saves one card's face as a PNG; the export code loads on first use. */
async function saveCardPng(
  { project, scope, captionOf }: CardContext,
  card: DeckCard,
  platform: ReturnType<typeof usePlatform>,
) {
  const { cardPng } = await import("../export/cardPng");
  const cardScope = { ...scope, row: card.row, index: card.index, copy: card.copy };
  const file = await cardPng(project, card.component, cardScope, captionOf(card), platform);
  await platform.files.saveAs(file.name, file.bytes, file.mime);
}

/**
 * What can be done with a deck card, as one list for the context menu, the
 * card sidebar and the keys (F2 edits the template with this card).
 */
export function useDeckCardActions(context: CardContext): (card: DeckCard) => CardAction[] {
  const { t } = useI18n();
  const navigate = useNavigate();
  const platform = usePlatform();
  const pick = usePreviewRows((s) => s.pick);
  const keyOf = useHotkeyLabels();
  const hint = (id: HotkeyId) => {
    const key = keyOf(id);
    return key ? { hint: key } : {};
  };
  const setCardOnly = usePreviewRows((s) => s.setCardOnly);
  const { project, deck, cards, table } = context;
  const updateTable = useTableUpdate(table?.id ?? "");

  const edit = (card: DeckCard, cardOnly: boolean) => {
    pick(card.component.id, { deck: deck.id, index: previewIndex(cards, card) });
    setCardOnly(cardOnly);
    void navigate(`/p/${project.id}/c/${card.component.id}`);
  };
  const editable = table && table.source.kind !== "gsheet";
  const copyActions = (card: DeckCard): CardAction[] => {
    const n = context.copies.of(card.row);
    const set = (to: number) => () => context.copies.set(card.row, to);
    return [
      {
        id: "copyMore",
        label: t("deck.copyMore"),
        ...hint("deck.copyMore"),
        separated: true,
        run: set(n + 1),
      },
      ...(n > 0
        ? [
            {
              id: "copyLess" as const,
              label: t("deck.copyLess"),
              ...hint("deck.copyLess"),
              run: set(n - 1),
            },
            {
              id: "remove" as const,
              label: t("deck.removeFromDeck"),
              ...hint("deck.remove"),
              run: set(0),
            },
          ]
        : []),
    ];
  };

  return (card) => [
    {
      id: "open",
      label: t("deck.openLarge"),
      ...hint("deck.open"),
      run: () => context.openLarge(card.index),
    },
    ...(card.component.joints.length
      ? [
          {
            id: "play" as const,
            label: t("play.open"),
            run: () => navigate(playPath(project.id, card.component.id, card.row.id)),
          },
        ]
      : []),
    {
      id: "edit",
      label: t("deck.editTemplate"),
      ...hint("deck.edit"),
      run: () => edit(card, false),
    },
    { id: "editCard", label: t("deck.editCardOnly"), run: () => edit(card, true) },
    ...(table
      ? [
          {
            id: "row" as const,
            label: t("deck.showRow"),
            separated: true,
            run: () =>
              navigate(`/p/${project.id}/t/${table.id}?row=${encodeURIComponent(card.row.id)}`),
          },
        ]
      : []),
    ...(editable
      ? [
          {
            id: "duplicate" as const,
            label: t("deck.duplicateRow"),
            run: () =>
              updateTable((tb) => {
                const at = tb.rows.findIndex((r) => r.id === card.row.id);
                addRow(tb, structuredClone(card.row.cells), at + 1);
              }),
          },
        ]
      : []),
    ...(editable ? copyActions(card) : []),
    {
      id: "png",
      label: t("deck.savePng"),
      separated: true,
      run: () => saveCardPng(context, card, platform),
    },
  ];
}
