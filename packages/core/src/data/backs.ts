import type { Component } from "../model/component";
import type { Deck } from "../model/data";
import type { Project } from "../model/project";
import { findComponent, resolveComponent } from "./variants";

/** Which side of which component is drawn on the back of a card. */
export interface BackFace {
  component: Component;
  side: "face" | "back";
}

/**
 * A card's back: the deck's back component when the deck names one that
 * exists, else the card component's own back side, else none.
 */
export function cardBack(
  project: Project,
  deck: Pick<Deck, "back"> | undefined,
  card: Component,
): BackFace | undefined {
  const deckBack = deck?.back && findComponent(project, deck.back);
  if (deckBack) return { component: resolveComponent(project, deckBack), side: "face" };
  return card.back ? { component: card, side: "back" } : undefined;
}
