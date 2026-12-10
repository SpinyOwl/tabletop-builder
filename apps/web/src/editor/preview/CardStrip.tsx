import { useMemo } from "react";
import { TriangleAlert } from "lucide-react";
import type { DeckCard } from "@ttb/core";
import type { RenderContext } from "@ttb/render-svg";
import { CardFace, type DeckScope } from "../../deck/CardFace";
import { useInView } from "../../deck/useInView";
import { useI18n } from "../../i18n/useI18n";
import { Icon } from "../../ui/Icon";
import { cardIssues } from "../../workbench/cardIssues";
import { useFontsLoaded } from "../useRenderContext";
import type { PreviewCard } from "./usePreviewCard";

interface ThumbProps {
  card: DeckCard;
  base: RenderContext;
  scope: DeckScope;
  current: boolean;
  problem: boolean;
  onPick(): void;
}

function Thumb({ card, base, scope, current, problem, onPick }: ThumbProps) {
  const [ref, seen] = useInView<HTMLLIElement>();
  const { t } = useI18n();
  return (
    <li ref={ref}>
      <button
        type="button"
        className="strip-card"
        aria-label={`#${card.index}`}
        aria-pressed={current}
        onClick={onPick}
      >
        {seen && <CardFace card={card} base={{ ...base, idPrefix: "s" }} scope={scope} />}
        {problem && (
          <span className="strip-problem" title={t("preview.cardProblem")}>
            <Icon of={TriangleAlert} size={12} />
          </span>
        )}
      </button>
    </li>
  );
}

/** Cards of the preview deck drawn with this template; a click previews one. */
export function CardStrip({ preview }: { preview: PreviewCard }) {
  const { t } = useI18n();
  const fonts = useFontsLoaded();
  const { cards, base, scope, deck, position } = preview;
  const project = scope?.project;
  const flagged = useMemo(() => {
    if (!project || !deck) return new Set<number>();
    const issues = cardIssues(project, fonts).filter((i) => i.deck === deck.id);
    return new Set(issues.map((i) => i.card));
  }, [project, deck, fonts]);
  if (!scope || cards.length === 0) return null;

  return (
    <ul className="card-strip" aria-label={t("preview.strip")}>
      {cards.map((card, i) => (
        <Thumb
          key={`${card.row.id}:${card.copy}`}
          card={card}
          base={base}
          scope={scope}
          current={position?.at === i + 1}
          problem={flagged.has(card.index)}
          onPick={() => preview.pickCard(i + 1)}
        />
      ))}
    </ul>
  );
}
