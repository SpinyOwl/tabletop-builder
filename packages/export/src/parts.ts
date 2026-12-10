import { partBounds, type Component, type Part, type Rect } from "@ttb/core";
import type { ExportCard, ExportSet } from "./plan";

/**
 * A part alone as a component of its own size: everything moved so the
 * part's box starts at 0,0. The part mode then draws only the part; its
 * box is a plain rectangle so the card's own shape doesn't clip it.
 */
export function partComponent(component: Component, part: Part, box: Rect): Component {
  const c = structuredClone(component);
  for (const child of c.face.children) {
    child.transform.x -= box.x;
    child.transform.y -= box.y;
  }
  for (const joint of c.joints) {
    if (joint.type === "rotate")
      joint.pivot = { x: joint.pivot.x - box.x, y: joint.pivot.y - box.y };
  }
  return {
    ...c,
    name: `${component.name} · ${part.name}`,
    width: box.w,
    height: box.h,
    radius: 0,
    shape: { kind: "rect" },
    back: undefined,
  };
}

/** The separate parts of a card, each as its own item without a back. */
function partCards(card: ExportCard): ExportCard[] {
  const { component } = card;
  return component.parts.flatMap((part) => {
    const box = part.separate ? partBounds(component.face, part) : undefined;
    if (!box) return [];
    return [
      {
        component: partComponent(component, part, box),
        scope: card.scope,
        name: `${card.name}-${part.name}`,
        mechanics: { kind: "part", part: part.id },
      },
    ];
  });
}

const hasSeparateParts = (card: ExportCard) => card.component.parts.some((p) => p.separate);

/**
 * What a print run lays out: each card with moving parts as its base (parts
 * hidden, pivot holes marked), then every separate part on its own, so
 * parts of one size share sheets.
 */
export function withParts(set: ExportSet): ExportSet {
  if (!set.cards.some(hasSeparateParts)) return set;
  const bases = set.cards.map((card): ExportCard =>
    hasSeparateParts(card) ? { ...card, mechanics: { kind: "base" } } : card,
  );
  return { ...set, cards: [...bases, ...set.cards.flatMap(partCards)] };
}
