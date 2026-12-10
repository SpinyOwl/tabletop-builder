import { useCallback, useMemo, useRef, type CSSProperties } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import { cardBack, type Deck, type DeckCard, type Project } from "@ttb/core";
import { useRenderContext } from "../editor/useRenderContext";
import { useI18n } from "../i18n/useI18n";
import { useOpenProject } from "../state/useOpenProject";
import { Slot } from "../workbench/slots";
import { CardTile } from "./CardTile";
import { useCardCaptions } from "./useCardCaptions";
import { clampSize, CARD_SIZE, useDeckViewPrefs } from "./deckViewPrefs";
import { DeckSettings } from "./DeckSettings";
import { DeckToolbar } from "./DeckToolbar";
import { useCtrlWheel } from "./useCtrlWheel";
import { useDeckView } from "./useDeckView";

const today = () => new Date().toISOString().slice(0, 10);

function DeckView({ project, deck }: { project: Project; deck: Deck }) {
  const { t } = useI18n();
  const { req, choose, table, cards } = useDeckView(project, deck);
  const base = useRenderContext(project, "d");
  const captionOf = useCardCaptions(cards, table, req);
  const [params] = useSearchParams();
  const focused = Number(params.get("card")) || undefined;
  const scope = useMemo(
    () => ({ project, table, total: cards.length, date: today(), req }),
    [project, table, cards.length, req],
  );
  const backs = useBacks(project, deck, cards);
  const [prefs, setPrefs] = useDeckViewPrefs(deck.id);
  const scroller = useRef<HTMLDivElement>(null);
  const stepSize = useCallback(
    (dir: 1 | -1) => setPrefs({ size: clampSize(prefs.size + dir * CARD_SIZE.step) }),
    [prefs.size, setPrefs],
  );
  useCtrlWheel(scroller, stepSize);
  const sizeVar = { "--card-size": `${prefs.size}px` } as CSSProperties;

  return (
    <div className="deck-view">
      <DeckToolbar
        project={project}
        req={req}
        onLocale={choose}
        prefs={prefs}
        onPrefs={setPrefs}
        count={t("deck.count", { cards: cards.length, rows: table?.rows.length ?? 0 })}
      />
      <div className="deck-scroll" ref={scroller} style={sizeVar}>
        {cards.length === 0 ? (
          <p className="muted deck-empty">{t("deck.empty")}</p>
        ) : (
          <ul className="deck-grid" data-side={prefs.side}>
            {cards.map((card) => (
              <CardTile
                key={`${card.row.id}:${card.copy}`}
                card={card}
                caption={captionOf(card)}
                base={base}
                scope={scope}
                focused={card.index === focused}
                side={prefs.side}
                back={backs.get(card.component)}
              />
            ))}
          </ul>
        )}
      </div>
      <Slot name="properties">
        <DeckSettings project={project} deck={deck} />
      </Slot>
    </div>
  );
}

/** Each component's back, so that cards of one component share the same object. */
function useBacks(project: Project, deck: Deck, cards: DeckCard[]) {
  return useMemo(() => {
    const components = new Set(cards.map((card) => card.component));
    return new Map([...components].map((c) => [c, cardBack(project, deck, c)]));
  }, [project, deck, cards]);
}

/** A deck of the project in its own tab: its settings and every card it makes. */
export function DeckPage() {
  const { projectId = "", deckId = "" } = useParams();
  const { project, missing } = useOpenProject(projectId);
  const { t } = useI18n();
  if (missing) return <div className="page">{t("project.notFound")}</div>;
  if (!project) return <div className="page muted">{t("common.loading")}</div>;
  const deck = project.decks.find((x) => x.id === deckId);
  if (!deck) {
    return (
      <div className="page">
        <p>{t("deck.notFound")}</p>
        <Link to={`/p/${projectId}`}>{t("common.back")}</Link>
      </div>
    );
  }
  return <DeckView project={project} deck={deck} />;
}
