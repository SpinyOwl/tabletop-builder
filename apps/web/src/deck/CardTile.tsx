import { useEffect } from "react";
import { useI18n } from "../i18n/useI18n";
import { CardFace, type FaceProps } from "./CardFace";
import { useInView } from "./useInView";

interface Props extends FaceProps {
  /** Opened from a problem: scrolled to and marked. */
  focused: boolean;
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
