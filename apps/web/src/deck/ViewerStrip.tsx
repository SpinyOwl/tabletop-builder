import { useMemo } from "react";
import type { DeckCard } from "@ttb/core";
import type { RenderContext } from "@ttb/render-svg";
import { CardFace, type DeckScope } from "./CardFace";
import { useInView } from "./useInView";

interface ThumbProps {
  card: DeckCard;
  label: string;
  base: RenderContext;
  scope: DeckScope;
  current: boolean;
  onPick(): void;
}

function Thumb({ card, label, base, scope, current, onPick }: ThumbProps) {
  const [ref, seen] = useInView<HTMLLIElement>();
  return (
    <li ref={ref}>
      <button
        type="button"
        className="cv-thumb"
        aria-label={label}
        aria-current={current || undefined}
        ref={current ? (el) => el?.scrollIntoView?.({ inline: "center", block: "nearest" }) : null}
        onClick={onPick}
      >
        {seen && <CardFace card={card} base={base} scope={scope} />}
      </button>
    </li>
  );
}

interface Props {
  cards: readonly DeckCard[];
  at: number;
  captionOf(card: DeckCard): string;
  base: RenderContext;
  scope: DeckScope;
  onPick(at: number): void;
}

/** Thumbnails of every card in view order under the large card; a click goes to one. */
export function ViewerStrip({ cards, at, captionOf, base, scope, onPick }: Props) {
  const thumbBase = useMemo(() => ({ ...base, idPrefix: `${base.idPrefix}v` }), [base]);
  return (
    <ul className="cv-strip">
      {cards.map((card, i) => (
        <Thumb
          key={`${card.row.id}:${card.copy}`}
          card={card}
          label={captionOf(card)}
          base={thumbBase}
          scope={scope}
          current={i === at}
          onPick={() => onPick(i)}
        />
      ))}
    </ul>
  );
}
