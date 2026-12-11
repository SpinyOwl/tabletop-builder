import { useMemo } from "react";
import {
  expandDeck,
  findTemplate,
  rowName,
  type CardScope,
  type Template,
  type DeckCard,
  type Project,
} from "@ttb/core";
import { cardContext, type RenderContext } from "@ttb/render-svg";

const today = () => new Date().toISOString().slice(0, 10);

export interface PlayCard {
  template: Template;
  /** The deck card played, if the template makes any. */
  card?: DeckCard | undefined;
  scope?: CardScope | undefined;
  ctx: RenderContext;
  title: string;
  /** Rows of the other cards drawn with the template, to step through. */
  rows: string[];
}

/** Cards the template draws in any deck, with the scope each one renders in. */
function cardsOf(project: Project, template: Template) {
  const req = { locale: project.defaultLocale, fallback: project.defaultLocale };
  return project.decks.flatMap((deck) => {
    const expanded = expandDeck(project, deck, req).cards;
    const table = project.tables.find((t) => t.id === deck.table);
    const base = { project, table, total: expanded.length, date: today(), req };
    return expanded
      .filter((c) => c.template.id === template.id && c.copy === 1)
      .map((card) => ({
        card,
        scope: { ...base, row: card.row, index: card.index, copy: card.copy } as CardScope,
      }));
  });
}

/** The template and the card (by row id, else the first one) that Play shows. */
export function usePlayCard(
  project: Project,
  templateId: string,
  rowId: string | null,
  base: RenderContext,
): PlayCard | undefined {
  return useMemo(() => {
    const template = findTemplate(project, templateId);
    if (!template) return undefined;
    const cards = cardsOf(project, template);
    const picked = cards.find((c) => c.card.row.id === rowId) ?? cards[0];
    const scope = picked?.scope;
    const table = scope?.table;
    const name = picked && table ? rowName(table, picked.card.row, scope.req) : undefined;
    return {
      template,
      card: picked?.card,
      scope,
      ctx: scope ? cardContext(base, scope) : base,
      title: name ?? template.name,
      rows: cards.map((c) => c.card.row.id),
    };
  }, [project, templateId, rowId, base]);
}
