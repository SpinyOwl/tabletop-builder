import { useMemo } from "react";
import {
  expandDeck,
  findComponent,
  rowName,
  type CardScope,
  type Component,
  type DeckCard,
  type Project,
} from "@ttb/core";
import { cardContext, type RenderContext } from "@ttb/render-svg";

const today = () => new Date().toISOString().slice(0, 10);

export interface PlayCard {
  component: Component;
  /** The deck card played, if the component makes any. */
  card?: DeckCard | undefined;
  scope?: CardScope | undefined;
  ctx: RenderContext;
  title: string;
  /** Rows of the other cards drawn with the component, to step through. */
  rows: string[];
}

/** Cards the component draws in any deck, with the scope each one renders in. */
function cardsOf(project: Project, component: Component) {
  const req = { locale: project.defaultLocale, fallback: project.defaultLocale };
  return project.decks.flatMap((deck) => {
    const expanded = expandDeck(project, deck, req).cards;
    const table = project.tables.find((t) => t.id === deck.table);
    const base = { project, table, total: expanded.length, date: today(), req };
    return expanded
      .filter((c) => c.component.id === component.id && c.copy === 1)
      .map((card) => ({
        card,
        scope: { ...base, row: card.row, index: card.index, copy: card.copy } as CardScope,
      }));
  });
}

/** The component and the card (by row id, else the first one) that Play shows. */
export function usePlayCard(
  project: Project,
  componentId: string,
  rowId: string | null,
  base: RenderContext,
): PlayCard | undefined {
  return useMemo(() => {
    const component = findComponent(project, componentId);
    if (!component) return undefined;
    const cards = cardsOf(project, component);
    const picked = cards.find((c) => c.card.row.id === rowId) ?? cards[0];
    const scope = picked?.scope;
    const table = scope?.table;
    const name = picked && table ? rowName(table, picked.card.row, scope.req) : undefined;
    return {
      component,
      card: picked?.card,
      scope,
      ctx: scope ? cardContext(base, scope) : base,
      title: name ?? component.name,
      rows: cards.map((c) => c.card.row.id),
    };
  }, [project, componentId, rowId, base]);
}
