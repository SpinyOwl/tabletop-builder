import {
  useCallback,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from "react";
import { Link, useParams } from "react-router";
import { cardBack, type Deck, type DeckCard, type Project } from "@ttb/core";
import { useRenderContext } from "../editor/useRenderContext";
import type { I18n } from "../i18n/context";
import { useI18n } from "../i18n/useI18n";
import { useOpenProject } from "../state/useOpenProject";
import { Slot } from "../workbench/slots";
import { arrangeDeck, type DeckTile } from "./arrangeDeck";
import { CardInspector } from "./CardInspector";
import { CardViewer } from "./CardViewer";
import { CardTile } from "./CardTile";
import { useCardCaptions } from "./useCardCaptions";
import { clampSize, CARD_SIZE, useDeckViewPrefs } from "./deckViewPrefs";
import { DeckGrid } from "./DeckGrid";
import { DeckSettings } from "./DeckSettings";
import { DeckToolbar } from "./DeckToolbar";
import { useCtrlWheel } from "./useCtrlWheel";
import { useDeckSelection } from "./useDeckSelection";
import { useDeckView } from "./useDeckView";

const today = () => new Date().toISOString().slice(0, 10);

function DeckView({ project, deck }: { project: Project; deck: Deck }) {
  const { t } = useI18n();
  const { req, choose, table, cards } = useDeckView(project, deck);
  const base = useRenderContext(project, "d");
  const [prefs, setPrefs] = useDeckViewPrefs(deck.id);
  const [query, setQuery] = useState("");
  const captionOf = useCardCaptions(cards, table, req, prefs.stacked);
  const { selected, select, onKeyDown } = useDeckSelection();
  const scope = useMemo(
    () => ({ project, table, total: cards.length, date: today(), req }),
    [project, table, cards.length, req],
  );
  const backs = useBacks(project, deck, cards);
  const groups = useMemo(
    () => arrangeDeck(cards, table, req, { ...prefs, query }),
    [cards, table, req, prefs, query],
  );
  const scroller = useCardSize(prefs.size, setPrefs);
  const chosen = cards.find((c) => c.index === selected);
  const isChosen = (card: DeckCard) =>
    chosen !== undefined &&
    (prefs.stacked ? card.row.id === chosen.row.id : card.index === chosen.index);
  const tiles = groups.flatMap((g) => g.tiles);
  const tabStop = tiles.find((x) => isChosen(x.card)) ?? tiles[0];
  const copiesOf = (card: DeckCard) => cards.filter((c) => c.row.id === card.row.id).length;
  const viewer = useCardViewer(tiles, select);
  const onGridKey = (e: KeyboardEvent<HTMLElement>) => {
    const tile = (e.target as HTMLElement).closest<HTMLElement>('[role="option"]');
    if ((e.key === "Enter" || e.key === " ") && tile) {
      e.preventDefault();
      viewer.open(Number(tile.dataset.index));
    } else onKeyDown(e);
  };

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
        count={countText(t, cards.length, table?.rows.length ?? 0, tiles)}
      />
      <div
        className="deck-scroll"
        ref={scroller}
        style={{ "--card-size": `${prefs.size}px` } as CSSProperties}
      >
        {cards.length === 0 && <p className="muted deck-empty">{t("deck.empty")}</p>}
        {cards.length > 0 && groups.length === 0 && (
          <p className="muted deck-empty">{t("deck.nothingFound")}</p>
        )}
        <DeckGrid
          groups={groups}
          grouped={prefs.groupBy !== null}
          side={prefs.side}
          label={deck.name}
          onKeyDown={onGridKey}
          tile={({ card, copies }) => (
            <CardTile
              key={`${card.row.id}:${card.copy}`}
              card={card}
              copies={copies}
              caption={captionOf(card)}
              base={base}
              scope={scope}
              selected={isChosen(card)}
              tabStop={tabStop?.card === card}
              onSelect={select}
              onOpen={viewer.open}
              side={prefs.side}
              back={backs.get(card.component)}
            />
          )}
        />
      </div>
      {viewer.at !== undefined && (
        <CardViewer
          cards={viewer.cards}
          at={viewer.at}
          table={table}
          req={req}
          base={base}
          scope={scope}
          backOf={(card) => backs.get(card.component)}
          captionOf={captionOf}
          onAt={viewer.setAt}
          onClose={viewer.close}
        />
      )}
      <Slot name="properties">
        {chosen && table && (
          <CardInspector
            project={project}
            table={table}
            card={chosen}
            copies={copiesOf(chosen)}
            total={cards.length}
            caption={captionOf(chosen)}
            req={req}
          />
        )}
        <DeckSettings key={String(!chosen)} project={project} deck={deck} collapsed={!!chosen} />
      </Slot>
      <Slot name="status">
        <DeckStatus
          deck={deck}
          caption={chosen && captionOf(chosen)}
          index={chosen?.index}
          total={cards.length}
        />
      </Slot>
    </div>
  );
}

interface StatusProps {
  deck: Deck;
  caption: string | undefined;
  index: number | undefined;
  total: number;
}

/** Status bar of the deck tab: the selected card and its place, else the deck's name. */
function DeckStatus({ deck, caption, index, total }: StatusProps) {
  const { t } = useI18n();
  return (
    <div className="statusbar">
      <span>
        {caption === undefined || index === undefined
          ? deck.name
          : t("deck.selected", { name: caption, index, total })}
      </span>
    </div>
  );
}

/** "6 cards from 3 rows", or "2 of 6 cards" while a search hides some. */
function countText(t: I18n["t"], total: number, rows: number, tiles: DeckTile[]) {
  const shown = tiles.reduce((n, tile) => n + tile.copies, 0);
  return shown === total
    ? t("deck.count", { cards: total, rows })
    : t("deck.countFound", { shown, cards: total });
}

/**
 * The large card view over the deck tab: opens at a card, pages through the
 * cards in view order, and on closing selects and focuses the last one shown.
 */
function useCardViewer(tiles: DeckTile[], select: (index: number) => void) {
  const cards = useMemo(() => tiles.map((tile) => tile.card), [tiles]);
  const [at, setAt] = useState<number>();
  const open = useCallback(
    (index: number) => {
      const i = cards.findIndex((c) => c.index === index);
      if (i >= 0) setAt(i);
    },
    [cards],
  );
  const close = useCallback(() => {
    const last = at === undefined ? undefined : cards[at];
    setAt(undefined);
    if (!last) return;
    select(last.index);
    requestAnimationFrame(() =>
      document.querySelector<HTMLElement>(`.deck-card[data-index="${last.index}"]`)?.focus(),
    );
  }, [at, cards, select]);
  return { cards, at, setAt, open, close };
}

/** Ref for the scroller whose Ctrl + wheel steps the card size. */
function useCardSize(size: number, setPrefs: (patch: { size: number }) => void) {
  const scroller = useRef<HTMLDivElement>(null);
  const stepSize = useCallback(
    (dir: 1 | -1) => setPrefs({ size: clampSize(size + dir * CARD_SIZE.step) }),
    [size, setPrefs],
  );
  useCtrlWheel(scroller, stepSize);
  return scroller;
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
