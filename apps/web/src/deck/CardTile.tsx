import { useEffect } from "react";
import { CardFace, type FaceProps } from "./CardFace";
import { useInView } from "./useInView";

interface Props extends FaceProps {
  /** Text under the card: its name and copy number. */
  caption: string;
  /** Opened from a problem: scrolled to and marked. */
  focused: boolean;
}

/** One card of the deck grid; drawn once it scrolls into view. */
export function CardTile(props: Props) {
  const [ref, seen] = useInView<HTMLLIElement>();
  const { card, caption, focused } = props;
  useEffect(() => {
    if (focused) ref.current?.scrollIntoView?.({ block: "center" });
  }, [focused, ref]);
  return (
    <li ref={ref} className="deck-card" aria-label={caption} aria-current={focused || undefined}>
      <div className="deck-face">
        {seen && <CardFace card={card} base={props.base} scope={props.scope} />}
      </div>
      <span className="deck-caption" title={caption}>
        {caption}
      </span>
    </li>
  );
}
