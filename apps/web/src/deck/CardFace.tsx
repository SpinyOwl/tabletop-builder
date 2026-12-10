import { useMemo } from "react";
import type { BackFace, CardScope, DeckCard } from "@ttb/core";
import { cardContext, renderComponentSvg, type RenderContext } from "@ttb/render-svg";
import { toReact } from "../editor/toReact";

/** Card scope shared by every card of a deck; each card adds its row and place. */
export type DeckScope = Omit<CardScope, "row" | "index" | "copy">;

/** A side of some component to draw: the card's face, or whatever its back is. */
export type DrawnSide = BackFace;

export interface FaceProps {
  card: DeckCard;
  base: RenderContext;
  scope: DeckScope;
}

/** One side of one deck card (its face unless `drawn` says otherwise), filled from its row; trimmed unless `bleed`. */
export function CardFace({
  card,
  base,
  scope,
  drawn,
  bleed = false,
}: FaceProps & { drawn?: DrawnSide; bleed?: boolean }) {
  const svg = useMemo(() => {
    const { component, side } = drawn ?? { component: card.component, side: "face" };
    const ctx = cardContext(
      { ...base, idPrefix: `${base.idPrefix}k${card.index}${component.id}${side[0]}_` },
      { ...scope, row: card.row, index: card.index, copy: card.copy },
    );
    return renderComponentSvg(component, side, ctx, { bleed });
  }, [card, base, scope, drawn, bleed]);
  return toReact(svg);
}
