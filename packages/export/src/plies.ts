import {
  isLayered,
  plyOf,
  plyStack,
  backPly,
  type PlyMaterial,
  type StackLayer,
  type Template,
} from "@ttb/core";
import { hasSeparateParts, partCards, withParts } from "./parts";
import type { ExportCard, ExportSet } from "./plan";

/** Node ids that belong to a separate (cut-apart) part. */
function separateNodes(template: Template): Set<string> {
  return new Set(template.parts.filter((p) => p.separate).flatMap((p) => p.nodes));
}

/** Whether a layer has a body to cut: anything besides its separate parts. */
function hasBody(layer: StackLayer, separate: ReadonlySet<string>): boolean {
  return layer.group.children.some((c) => c.visible && !separate.has(c.id));
}

/** The reverse a layer piece prints: the card's back on the back layer, else its own reverse. */
function pieceBack(card: ExportCard, layer: StackLayer, isBackLayer: boolean) {
  if (isBackLayer) return card.back;
  const { ply } = layer;
  if (ply.print !== "both" || !ply.reverse) return undefined;
  return { template: { ...card.template, back: ply.reverse }, side: "back" as const };
}

/** One layer of a card as a piece: drawn alone, cut along its own outline. */
function layerCard(card: ExportCard, layer: StackLayer, index: number): ExportCard {
  const { template } = card;
  const { ply } = layer;
  return {
    ...card,
    template: ply.shape ? { ...template, shape: ply.shape } : template,
    name: `${card.name}-${ply.name}`,
    back: pieceBack(card, layer, backPly(template)?.id === ply.id),
    // A layer with its own outline keeps the bleed past it, like the card's own outline.
    plies: { kind: "only", ply: ply.id, bleed: template.bleed },
    mechanics: hasSeparateParts(card) ? { kind: "base" } : card.mechanics,
    piece: {
      material: ply.material,
      code: `${card.scope.index}·${index + 1}`,
      blank: ply.print === "none" || undefined,
    },
  };
}

/** The material of the layer a part's piece is cut from. */
function partMaterial(template: Template, partId: string): PlyMaterial {
  const node = template.parts.find((p) => p.id === partId)?.nodes[0];
  return (node ? plyOf(template, node)?.material : undefined) ?? "paper";
}

/** Separate parts of a layered card, coded after its layers. */
function layeredPartCards(card: ExportCard, layers: number): ExportCard[] {
  return partCards(card).map((part, i) => ({
    ...part,
    piece: {
      material:
        part.mechanics?.kind === "part"
          ? partMaterial(card.template, part.mechanics.part)
          : "paper",
      code: `${card.scope.index}·${layers + i + 1}`,
    },
  }));
}

/** Every piece of one layered card: each layer with a body, then its separate parts. */
function layerPieces(card: ExportCard): ExportCard[] {
  const stack = plyStack(card.template);
  const separate = separateNodes(card.template);
  const layers = stack.flatMap((layer, i) =>
    hasBody(layer, separate) ? [layerCard(card, layer, i)] : [],
  );
  return [...layers, ...layeredPartCards(card, stack.length)];
}

/**
 * What a print run lays out once layers are taken apart: each layered
 * card becomes one piece per layer (bottom first) plus its separate parts;
 * unlayered cards stay whole (see {@link printPieces} for their parts).
 */
export function withPlies(set: ExportSet): ExportSet {
  if (!set.cards.some((c) => isLayered(c.template))) return set;
  const cards = set.cards.flatMap((card) =>
    isLayered(card.template) ? layerPieces(card) : [card],
  );
  return { ...set, cards };
}

/** The materials a set prints on, in first-seen order; unlayered cards are paper. */
export function setMaterials(set: ExportSet): PlyMaterial[] {
  return [...new Set(set.cards.map((c) => c.piece?.material ?? "paper"))];
}

/** Only the pieces cut from one material (unlayered cards count as paper). */
export function materialSet(set: ExportSet, material: PlyMaterial): ExportSet {
  return { ...set, cards: set.cards.filter((c) => (c.piece?.material ?? "paper") === material) };
}

/**
 * Everything a print run cuts: layered cards as their layer pieces, other
 * cards whole with their separate parts apart.
 */
export function printPieces(set: ExportSet): ExportSet {
  return withParts(withPlies(set));
}
