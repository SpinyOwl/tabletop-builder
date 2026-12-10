import { useEffect, useMemo } from "react";
import type { CardScope, DeckCard } from "@ttb/core";
import { cardContext, renderComponentSvg, type RenderContext } from "@ttb/render-svg";
import { toReact } from "../editor/toReact";
import { useI18n } from "../i18n/useI18n";
import { useInView } from "./useInView";

interface FaceProps {
  card: DeckCard;
  base: RenderContext;
  scope: Omit<CardScope, "row" | "index" | "copy">;
}

interface Props extends FaceProps {
  /** Opened from a problem: scrolled to and marked. */
  focused: boolean;
}

function CardFace({ card, base, scope }: FaceProps) {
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
  const { card, focused } = props;
  const { t } = useI18n();
  useEffect(() => {
    if (focused) ref.current?.scrollIntoView?.({ block: "center" });
  }, [focused, ref]);
  return (
    <li
      ref={ref}
      className="deck-card"
      aria-label={`#${card.index}`}
      aria-current={focused || undefined}
    >
      <div className="deck-face">
        {seen && <CardFace card={card} base={props.base} scope={props.scope} />}
      </div>
      <span className="deck-caption">
        #{card.index}
        {card.copy > 1 && ` · ${t("deck.copy", { n: card.copy })}`}
      </span>
    </li>
  );
}
