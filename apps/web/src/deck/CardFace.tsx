import { useMemo } from "react";
import type { CardScope, DeckCard } from "@ttb/core";
import { cardContext, renderComponentSvg, type RenderContext } from "@ttb/render-svg";
import { toReact } from "../editor/toReact";

/** Card scope shared by every card of a deck; each card adds its row and place. */
export type DeckScope = Omit<CardScope, "row" | "index" | "copy">;

export interface FaceProps {
  card: DeckCard;
  base: RenderContext;
  scope: DeckScope;
}

/** Face of one deck card, filled from its row. */
export function CardFace({ card, base, scope }: FaceProps) {
  const svg = useMemo(() => {
    const ctx = cardContext(
      { ...base, idPrefix: `${base.idPrefix}k${card.index}_` },
      { ...scope, row: card.row, index: card.index, copy: card.copy },
    );
    return renderComponentSvg(card.component, "face", ctx, { bleed: false });
  }, [card, base, scope]);
  return toReact(svg);
}
