import {
  useCallback,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { ZoomIn } from "lucide-react";
import { Link, useParams } from "react-router";
import {
  cardBack,
  type Deck,
  type DeckCard,
  type LocaleRequest,
  type Project,
  type Table,
} from "@ttb/core";
import { useRenderContext } from "../editor/useRenderContext";
import type { I18n } from "../i18n/context";
import { useI18n } from "../i18n/useI18n";
import type { HotkeyId } from "../keymap/catalog";
import { useKeymap } from "../keymap/keymapStore";
import { pressedAction } from "../keymap/useHotkeys";
import { useOpenProject } from "../state/useOpenProject";
import { Icon } from "../ui/Icon";
import { Slot } from "../workbench/slots";
import type { DeckTile } from "./arrangeDeck";
import { hasOwnEdits, useRowProblems } from "./cardProblems";
import { useArrangedDeck } from "./useArrangedDeck";
import type { DeckScope } from "./CardFace";
import { CardInspector } from "./CardInspector";
import { CardViewer } from "./CardViewer";
import { HandViewer, type CardDrawing } from "./HandViewer";
import { CardTile } from "./CardTile";
import { PopupMenu } from "../ui/PopupMenu";
import { useCardCaptions } from "./useCardCaptions";
import {
  useDeckCardActions,
  type CardAction,
  type CardActionId,
  type CardContext,
} from "./deckCardActions";
import { clampSize, CARD_SIZE, useDeckViewPrefs } from "./deckViewPrefs";
import { DeckGrid } from "./DeckGrid";
import { DeckSettings } from "./DeckSettings";
import { DeckToolbar } from "./DeckToolbar";
import { CardSizeSlider } from "./CardSizeSlider";
import { useCtrlWheel } from "./useCtrlWheel";
import { useDeckSelection } from "./useDeckSelection";
import { DeckStructure } from "./DeckStructure";
import { useDeckView } from "./useDeckView";
import { usePaletteCommands } from "./usePaletteCommands";
import { useRowCopies } from "./useRowCopies";

const today = () => new Date().toISOString().slice(0, 10);

function DeckView({ project, deck }: { project: Project; deck: Deck }) {
  const { t } = useI18n();
  const { req, choose, table, cards, problems } = useDeckView(project, deck);
  const base = useRenderContext(project, "d");
  const [prefs, setPrefs] = useDeckViewPrefs(deck.id);
  const captionOf = useCardCaptions(cards, table, req, prefs.stacked);
  const { selected, select, onKeyDown } = useDeckSelection();
  const scope = useDeckScope(project, table, cards.length, req);
  const backs = useBacks(project, cards);
  const flagged = useRowProblems(project, { deck, table, cards, problems, req });
  const { filter, groups, tiles } = useArrangedDeck(cards, table, req, prefs, flagged);
  const scroller = useCardSize(prefs.size, setPrefs);
  const chosen = cards.find((c) => c.index === selected);
  const isChosen = (card: DeckCard) =>
    chosen !== undefined &&
    (prefs.stacked ? card.row.id === chosen.row.id : card.index === chosen.index);
  const tabStop = tiles.find((x) => isChosen(x.card)) ?? tiles[0];
  const viewer = useCardViewer(tiles, select);
  const rowCopies = useRowCopies(deck, table);
  const commands = useTileCommands(
    { project, deck, cards, table, scope, captionOf, copies: rowCopies, openLarge: viewer.open },
    onKeyDown,
  );
  const hand = useHandShown();
  usePaletteCommands({ viewer, actionsOf: commands.actionsOf, captionOf, filter, chosen, hand });

  return (
    <div className="deck-view">
      <DeckToolbar
        project={project}
        table={table}
        filter={filter}
        req={req}
        onLocale={choose}
        prefs={prefs}
        onPrefs={setPrefs}
        onDeal={cards.length > 0 ? hand.show : undefined}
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
          onKeyDown={commands.onGridKey}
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
              onMenu={commands.openMenu}
              rowCopies={rowCopies}
              problems={flagged.get(card.row.id)}
              edited={hasOwnEdits(deck, card.row.id)}
              side={prefs.side}
              back={backs.get(card.component)}
            />
          )}
        />
      </div>
      <LargeViews
        viewer={viewer}
        hand={hand}
        cards={cards}
        drawing={{
          table,
          req,
          base,
          scope,
          backOf: (card) => backs.get(card.component),
          captionOf,
        }}
        actionsOf={commands.actionsOf}
      />
      <TileMenu commands={commands} />
      <DeckStructure tiles={tiles} captionOf={captionOf} isChosen={isChosen} onSelect={select} />
      <Slot name="properties">
        {chosen && table && (
          <CardInspector
            project={project}
            table={table}
            card={chosen}
            copies={rowCopies.of(chosen.row)}
            total={cards.length}
            caption={captionOf(chosen)}
            req={req}
            actions={commands.actionsOf(chosen)}
            rowCopies={rowCopies}
            problems={flagged.get(chosen.row.id)}
          />
        )}
        <DeckSettings key={String(!chosen)} project={project} deck={deck} collapsed={!!chosen} />
      </Slot>
      <Slot name="status">
        <DeckStatus
          deck={deck}
          count={countText(t, cards.length, table?.rows.length ?? 0, tiles)}
          caption={chosen && captionOf(chosen)}
          index={chosen?.index}
          total={cards.length}
          size={<CardSizeSlider size={prefs.size} onSize={(size) => setPrefs({ size })} />}
        />
      </Slot>
    </div>
  );
}

/** Whether «deal a hand» is open. */
function useHandShown() {
  const [shown, setShown] = useState(false);
  const show = useCallback(() => setShown(true), []);
  const close = useCallback(() => setShown(false), []);
  return { shown, show, close };
}

type HandShown = ReturnType<typeof useHandShown>;

interface LargeViewsProps {
  viewer: ReturnType<typeof useCardViewer>;
  hand: HandShown;
  cards: readonly DeckCard[];
  drawing: CardDrawing;
  actionsOf(card: DeckCard): CardAction[];
}

/** The large card view and the dealt hand, while open; both offer the card's actions. */
function LargeViews({ viewer, hand, cards, drawing, actionsOf }: LargeViewsProps) {
  const viewerActions = (card: DeckCard) => actionsOf(card).filter((a) => a.id !== "open");
  return (
    <>
      {viewer.at !== undefined && (
        <CardViewer
          {...drawing}
          cards={viewer.cards}
          at={viewer.at}
          actions={viewerActions(viewer.cards[viewer.at]!)}
          onAt={viewer.setAt}
          onClose={viewer.close}
        />
      )}
      {hand.shown && (
        <HandViewer
          cards={cards}
          drawing={drawing}
          actionsOf={viewerActions}
          onClose={hand.close}
        />
      )}
    </>
  );
}

interface StatusProps {
  deck: Deck;
  /** "6 cards from 3 rows" or "2 of 6 cards". */
  count: string;
  caption: string | undefined;
  index: number | undefined;
  total: number;
  /** Card size slider, at the right end like the editor's zoom. */
  size: ReactNode;
}

/** Status bar of the deck tab: the selected card and its place, else the deck's name; the card count. */
function DeckStatus({ deck, count, caption, index, total, size }: StatusProps) {
  const { t } = useI18n();
  return (
    <div className="statusbar">
      <span>
        {caption === undefined || index === undefined
          ? deck.name
          : t("deck.selected", { name: caption, index, total })}
      </span>
      <span className="deck-count">{count}</span>
      <span className="grow" />
      <span className="deck-status-size">
        <Icon of={ZoomIn} size={13} />
        {size}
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

interface CardMenu {
  at: { x: number; y: number };
  items: CardAction[];
}

const TILE_KEYS: Partial<Record<HotkeyId, CardActionId>> = {
  "deck.open": "open",
  "deck.edit": "edit",
  "deck.copyMore": "copyMore",
  "deck.copyLess": "copyLess",
  "deck.remove": "remove",
};

/**
 * Keys on a focused tile (from the keymap): Enter or Space open it large, F2 (or E) edits it, + − Del
 * change its copies, the menu key opens its menu.
 */
function tileKeyAction(e: KeyboardEvent<HTMLElement>): CardActionId | "menu" | undefined {
  if (e.key === "ContextMenu" || (e.shiftKey && e.key === "F10")) return "menu";
  const ids = Object.keys(TILE_KEYS) as HotkeyId[];
  const id = pressedAction(e.nativeEvent, ids, useKeymap.getState().overrides);
  return id && TILE_KEYS[id];
}

/** Runs card actions by deck index: from the keys or the context menu. */
function useTileCommands(context: CardContext, onKeyDown: (e: KeyboardEvent<HTMLElement>) => void) {
  const actionsOf = useDeckCardActions(context);
  const { cards } = context;
  const [menu, setMenu] = useState<CardMenu | null>(null);
  const byIndex = (index: number) => cards.find((c) => c.index === index);
  const run = (index: number, id: CardActionId) => {
    const card = byIndex(index);
    const action = card && actionsOf(card).find((a) => a.id === id);
    void action?.run();
  };
  const openMenu = (index: number, at: CardMenu["at"]) => {
    const card = byIndex(index);
    if (card) setMenu({ at, items: actionsOf(card) });
  };
  const closeMenu = useCallback(() => {
    setMenu(null);
    requestAnimationFrame(() => {
      if (document.activeElement !== document.body) return;
      document.querySelector<HTMLElement>('.deck-card[aria-selected="true"]')?.focus();
    });
  }, []);
  /** A card command for a key on a tile, else the arrow keys of the selection. */
  const onGridKey = (e: KeyboardEvent<HTMLElement>) => {
    const tile = (e.target as HTMLElement).closest<HTMLElement>('[role="option"]');
    const action = tile && tileKeyAction(e);
    if (!tile || !action) return onKeyDown(e);
    e.preventDefault();
    const index = Number(tile.dataset.index);
    if (action !== "menu") run(index, action);
    else {
      const box = tile.getBoundingClientRect();
      openMenu(index, { x: box.left + 16, y: box.top + 16 });
    }
  };
  return { actionsOf, menu, closeMenu, run, openMenu, onGridKey };
}

/** The context menu of a card, while open. */
function TileMenu({ commands }: { commands: ReturnType<typeof useTileCommands> }) {
  const { t } = useI18n();
  const { menu, closeMenu } = commands;
  if (!menu) return null;
  return (
    <PopupMenu at={menu.at} label={t("deck.cardActions")} items={menu.items} onClose={closeMenu} />
  );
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

/** What every card of the deck shares when it is drawn. */
function useDeckScope(
  project: Project,
  table: Table | undefined,
  total: number,
  req: LocaleRequest,
): DeckScope {
  return useMemo(
    () => ({ project, table, total, date: today(), req }),
    [project, table, total, req],
  );
}

/** Each component's back, so that cards of one component share the same object. */
function useBacks(project: Project, cards: DeckCard[]) {
  return useMemo(() => {
    const components = new Set(cards.map((card) => card.component));
    return new Map([...components].map((c) => [c, cardBack(project, c)]));
  }, [project, cards]);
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
