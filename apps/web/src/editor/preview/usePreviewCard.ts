import { useMemo } from "react";
import {
  expandDeck,
  fieldText,
  rowField,
  shownLocale,
  type Component,
  type Deck,
  type DeckCard,
  type Project,
} from "@ttb/core";
import { cardContext, type RenderContext } from "@ttb/render-svg";
import type { DeckScope } from "../../deck/CardFace";
import { usePreviewLocale } from "../../state/previewLocale";
import { usePreviewRows, type PreviewPick } from "./previewRowStore";

export interface DeckCards {
  deck: Deck;
  /** Cards of the deck drawn with this component. */
  cards: DeckCard[];
}

const today = () => new Date().toISOString().slice(0, 10);

/** Decks with cards drawn by the component (as template or as a row's variant). */
function decksUsing(project: Project, component: Component, locale: string): DeckCards[] {
  const req = { locale, fallback: project.defaultLocale };
  return project.decks
    .filter((deck) => deck.template === component.id || deck.templateColumn !== undefined)
    .map((deck) => ({
      deck,
      cards: expandDeck(project, deck, req).cards.filter((c) => c.component.id === component.id),
    }))
    .filter((entry) => entry.cards.length > 0);
}

function pickedEntry(decks: DeckCards[], pick: PreviewPick | undefined) {
  if (pick === null) return undefined;
  const entry = pick ? decks.find((d) => d.deck.id === pick.deck) : decks[0];
  if (!entry) return undefined;
  const at = Math.min(Math.max((pick?.index ?? 1) - 1, 0), entry.cards.length - 1);
  return { entry, at };
}

/**
 * The deck card the editor previews the component with, and a render context
 * that fills {{fields}} from it in the preview language.
 */
export function usePreviewCard(project: Project, component: Component, base: RenderContext) {
  const { chosen, choose } = usePreviewLocale();
  const locale = shownLocale(project, chosen);
  const pick = usePreviewRows((s) => s.picks[component.id]);
  const setPick = usePreviewRows((s) => s.pick);
  const decks = useMemo(() => decksUsing(project, component, locale), [project, component, locale]);
  const picked = pickedEntry(decks, pick);
  const card = picked?.entry.cards[picked.at];
  const deck = picked?.entry.deck;

  const scope = useMemo((): DeckScope | undefined => {
    if (!deck) return undefined;
    const req = { locale, fallback: project.defaultLocale };
    const table = project.tables.find((t) => t.id === deck.table);
    const total = expandDeck(project, deck, req).cards.length;
    return { project, table, total, date: today(), req };
  }, [deck, locale, project]);

  const renderCtx = useMemo(() => {
    if (!card || !scope) return base;
    return cardContext(base, { ...scope, row: card.row, index: card.index, copy: card.copy });
  }, [base, card, scope]);

  const title = useMemo(() => {
    const table = project.tables.find((t) => t.id === deck?.table);
    const first = table?.columns[0];
    if (!card || !first) return "";
    const req = { locale, fallback: project.defaultLocale };
    const scope = { project, table, row: card.row, index: 0, copy: 1, total: 0, date: "", req };
    return fieldText(rowField(scope, first.name));
  }, [card, deck, locale, project]);

  const pickDeck = (id: string | null) =>
    setPick(component.id, id === null ? null : { deck: id, index: 1 });
  /** Shows the card at a 1-based position among the deck's cards of this component. */
  const pickCard = (position: number) => {
    if (picked) setPick(component.id, { deck: picked.entry.deck.id, index: position });
  };
  const step = (by: 1 | -1) => {
    if (!picked) return;
    const count = picked.entry.cards.length;
    pickCard(((picked.at + by + count) % count) + 1);
  };

  return {
    decks,
    deck,
    card,
    cards: picked?.entry.cards ?? [],
    base,
    scope,
    position: picked && { at: picked.at + 1, of: picked.entry.cards.length },
    title,
    renderCtx,
    locale,
    chooseLocale: choose,
    pickDeck,
    pickCard,
    step,
  };
}

export type PreviewCard = ReturnType<typeof usePreviewCard>;
