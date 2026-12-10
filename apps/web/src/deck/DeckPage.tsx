import { Fragment, useCallback, useMemo, useRef, useState, type CSSProperties } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import { cardBack, type Deck, type DeckCard, type Project } from "@ttb/core";
import { useRenderContext } from "../editor/useRenderContext";
import type { I18n } from "../i18n/context";
import { useI18n } from "../i18n/useI18n";
import { useOpenProject } from "../state/useOpenProject";
import { Slot } from "../workbench/slots";
import { arrangeDeck, type DeckTile, type TileGroup } from "./arrangeDeck";
import { CardTile } from "./CardTile";
import { useCardCaptions } from "./useCardCaptions";
import { clampSize, CARD_SIZE, useDeckViewPrefs } from "./deckViewPrefs";
import { DeckGroup } from "./DeckGroup";
import { DeckSettings } from "./DeckSettings";
import { DeckToolbar } from "./DeckToolbar";
import { useCtrlWheel } from "./useCtrlWheel";
import { useDeckView } from "./useDeckView";

const today = () => new Date().toISOString().slice(0, 10);

function DeckView({ project, deck }: { project: Project; deck: Deck }) {
  const { t } = useI18n();
  const { req, choose, table, cards } = useDeckView(project, deck);
  const base = useRenderContext(project, "d");
  const [prefs, setPrefs] = useDeckViewPrefs(deck.id);
  const [query, setQuery] = useState("");
  const captionOf = useCardCaptions(cards, table, req, prefs.stacked);
  const [params] = useSearchParams();
  const focused = cards.find((c) => c.index === Number(params.get("card")));
  const scope = useMemo(
    () => ({ project, table, total: cards.length, date: today(), req }),
    [project, table, cards.length, req],
  );
  const backs = useBacks(project, deck, cards);
  const groups = useMemo(
    () => arrangeDeck(cards, table, req, { ...prefs, query }),
    [cards, table, req, prefs, query],
  );
  const scroller = useRef<HTMLDivElement>(null);
  const stepSize = useCallback(
    (dir: 1 | -1) => setPrefs({ size: clampSize(prefs.size + dir * CARD_SIZE.step) }),
    [prefs.size, setPrefs],
  );
  useCtrlWheel(scroller, stepSize);
  const sizeVar = { "--card-size": `${prefs.size}px` } as CSSProperties;
  const isFocused = (card: DeckCard) =>
    focused !== undefined &&
    (prefs.stacked ? card.row.id === focused.row.id : card.index === focused.index);
  const grid = (tiles: DeckTile[]) => (
    <ul className="deck-grid" data-side={prefs.side}>
      {tiles.map(({ card, copies }) => (
        <CardTile
          key={`${card.row.id}:${card.copy}`}
          card={card}
          copies={copies}
          caption={captionOf(card)}
          base={base}
          scope={scope}
          focused={isFocused(card)}
          side={prefs.side}
          back={backs.get(card.component)}
        />
      ))}
    </ul>
  );

  return (
    <div className="deck-view">
      <DeckToolbar
        project={project}
        table={table}
        query={query}
        onQuery={setQuery}
        req={req}
        onLocale={choose}
        prefs={prefs}
        onPrefs={setPrefs}
        count={countText(t, cards.length, table?.rows.length ?? 0, groups)}
      />
      <div className="deck-scroll" ref={scroller} style={sizeVar}>
        {cards.length === 0 && <p className="muted deck-empty">{t("deck.empty")}</p>}
        {cards.length > 0 && groups.length === 0 && (
          <p className="muted deck-empty">{t("deck.nothingFound")}</p>
        )}
        {prefs.groupBy === null
          ? groups.map((g) => <Fragment key="all">{grid(g.tiles)}</Fragment>)
          : groups.map((g) => (
              <DeckGroup key={g.label} label={g.label} count={cardCount(g.tiles)}>
                {grid(g.tiles)}
              </DeckGroup>
            ))}
      </div>
      <Slot name="properties">
        <DeckSettings project={project} deck={deck} />
      </Slot>
    </div>
  );
}

const cardCount = (tiles: DeckTile[]) => tiles.reduce((n, tile) => n + tile.copies, 0);

/** "6 cards from 3 rows", or "2 of 6 cards" while a search hides some. */
function countText(t: I18n["t"], total: number, rows: number, groups: TileGroup[]) {
  const shown = groups.reduce((n, g) => n + cardCount(g.tiles), 0);
  return shown === total
    ? t("deck.count", { cards: total, rows })
    : t("deck.countFound", { shown, cards: total });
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
