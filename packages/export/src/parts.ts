import { partBounds, type Template, type Part, type Rect } from "@ttb/core";
import type { ExportCard, ExportSet } from "./plan";

/**
 * A part alone as a template of its own size: everything moved so the
 * part's box starts at 0,0. The part mode then draws only the part; its
 * box is a plain rectangle so the card's own shape doesn't clip it.
 */
export function partTemplate(template: Template, part: Part, box: Rect): Template {
  const c = structuredClone(template);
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
    name: `${template.name} · ${part.name}`,
    width: box.w,
    height: box.h,
    radius: 0,
    shape: { kind: "rect" },
    back: undefined,
  };
}

/** The separate parts of a card, each as its own item without a back. */
export function partCards(card: ExportCard): ExportCard[] {
  const { template } = card;
  return template.parts.flatMap((part) => {
    const box = part.separate ? partBounds(template.face, part) : undefined;
    if (!box) return [];
    return [
      {
        template: partTemplate(template, part, box),
        scope: card.scope,
        name: `${card.name}-${part.name}`,
        mechanics: { kind: "part", part: part.id },
      },
    ];
  });
}

export const hasSeparateParts = (card: ExportCard) => card.template.parts.some((p) => p.separate);

/**
 * What a print run lays out: each card with moving parts as its base (parts
 * hidden, pivot holes marked), then every separate part on its own, so
 * parts of one size share sheets.
 */
export function withParts(set: ExportSet): ExportSet {
  if (!set.cards.some(needsParts)) return set;
  const bases = set.cards.map((card): ExportCard =>
    needsParts(card) ? { ...card, mechanics: { kind: "base" } } : card,
  );
  const parts = set.cards.flatMap((card) => (needsParts(card) ? partCards(card) : []));
  return { ...set, cards: [...bases, ...parts] };
}

/** A whole card (not a layer piece, which brings its own parts) with parts to cut apart. */
const needsParts = (card: ExportCard) => !card.piece && hasSeparateParts(card);
