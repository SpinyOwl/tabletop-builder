import { useMemo } from "react";
import type { CardScope, DeckCard } from "@ttb/core";
import { cardContext, renderComponentSvg, type RenderContext } from "@ttb/render-svg";
import { toReact } from "../editor/toReact";
import { useI18n } from "../i18n/useI18n";
import { useInView } from "./useInView";

interface Props {
  card: DeckCard;
  base: RenderContext;
  scope: Omit<CardScope, "row" | "index" | "copy">;
}

function CardFace({ card, base, scope }: Props) {
  const svg = useMemo(() => {
    const ctx = cardContext(
      { ...base, idPrefix: `${base.idPrefix}k${card.index}_` },
      { ...scope, row: card.row, index: card.index, copy: card.copy },
    );
    return renderComponentSvg(card.component, "face", ctx, { bleed: false });
  }, [card, base, scope]);
  return toReact(svg);
}

/** One card of the deck grid; drawn once it scrolls into view. */
export function CardTile(props: Props) {
  const [ref, seen] = useInView<HTMLLIElement>();
  const { card } = props;
  const { t } = useI18n();
  return (
    <li ref={ref} className="deck-card" aria-label={`#${card.index}`}>
      <div className="deck-face">{seen && <CardFace {...props} />}</div>
      <span className="deck-caption">
        #{card.index}
        {card.copy > 1 && ` · ${t("deck.copy", { n: card.copy })}`}
      </span>
    </li>
  );
}
