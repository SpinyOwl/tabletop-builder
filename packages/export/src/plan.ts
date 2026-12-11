import {
  cardBack,
  createNamer,
  expandDeck,
  resolveComponent,
  type BackFace,
  type CardScope,
  type Component,
  type Deck,
  type DeckProblem,
  type PrintProfile,
  type Project,
} from "@ttb/core";
import type { MechanicsMode } from "@ttb/render-svg";
import { cardFileStem } from "./fileNames";
import { exportLocales } from "./locales";

export type ExportTarget =
  { kind: "deck"; id: string } | { kind: "component"; id: string } | { kind: "project" };

/** One card to draw: its component, the scope its fields read, its back. */
export interface ExportCard {
  component: Component;
  scope: CardScope;
  back?: BackFace | undefined;
  /** File name without extension, from the profile pattern. */
  name: string;
  /** How moving parts are drawn on the face; none = assembled at their start. */
  mechanics?: MechanicsMode | undefined;
}

/** Everything one language exports. */
export interface ExportSet {
  locale: string;
  cards: ExportCard[];
}

export interface ExportPlan {
  sets: ExportSet[];
  problems: DeckProblem[];
}

type Settings = Pick<PrintProfile, "locales" | "fileNamePattern">;
type Req = CardScope["req"];

function deckCards(project: Project, deck: Deck, req: Req, date: string) {
  const { cards, problems } = expandDeck(project, deck, req);
  const table = project.tables.find((t) => t.id === deck.table);
  const total = cards.length;
  const items = cards.map((card) => ({
    component: card.component,
    scope: { project, table, row: card.row, index: card.index, copy: card.copy, total, date, req },
    back: cardBack(project, card.component),
  }));
  return { items, problems };
}

function componentCard(project: Project, component: Component, req: Req, date: string) {
  const resolved = resolveComponent(project, component);
  const scope = { project, index: 1, copy: 1, total: 1, date, req };
  return { component: resolved, scope, back: cardBack(project, resolved) };
}

/** Components drawn as part of others (deck templates, shared backs) and every variant of them. */
function drawnWithOthers(project: Project): Set<string> {
  const used = new Set([
    ...project.decks.map((d) => d.template),
    ...project.components.flatMap((c) => (c.sharedBack ? [c.sharedBack] : [])),
  ]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const c of project.components) {
      if (c.extends && used.has(c.extends) && !used.has(c.id)) {
        used.add(c.id);
        grew = true;
      }
    }
  }
  return used;
}

function targetCards(project: Project, target: ExportTarget, req: Req, date: string) {
  const decks =
    target.kind === "deck"
      ? project.decks.filter((d) => d.id === target.id)
      : target.kind === "project"
        ? project.decks
        : [];
  const fromDecks = decks.map((d) => deckCards(project, d, req, date));
  const standalone =
    target.kind === "component"
      ? project.components.filter((c) => c.id === target.id)
      : target.kind === "project"
        ? project.components.filter((c) => !drawnWithOthers(project).has(c.id))
        : [];
  return {
    items: [
      ...fromDecks.flatMap((d) => d.items),
      ...standalone.map((c) => componentCard(project, c, req, date)),
    ],
    problems: fromDecks.flatMap((d) => d.problems),
  };
}

/**
 * What an export writes: per language of the profile, the cards of a deck,
 * one component, or the whole project (every deck, then components no deck
 * draws), each with its back and a file name unique within its language.
 * Deck problems come from the first language only, since they don't
 * depend on it.
 */
export function planExport(
  project: Project,
  target: ExportTarget,
  profile: Settings,
  date: string,
): ExportPlan {
  const fallback = project.defaultLocale;
  const perLocale = exportLocales(project, profile).map((locale) => {
    const { items, problems } = targetCards(project, target, { locale, fallback }, date);
    const unique = createNamer();
    const cards = items.map((item) => ({
      ...item,
      name: unique(cardFileStem(profile.fileNamePattern, item.scope)),
    }));
    return { set: { locale, cards }, problems };
  });
  return { sets: perLocale.map((p) => p.set), problems: perLocale[0]?.problems ?? [] };
}
