import { useEffect } from "react";
import { Maximize2, PencilLine, TriangleAlert } from "lucide-react";
import { useI18n } from "../i18n/useI18n";
import { Icon } from "../ui/Icon";
import { CardFace, type DrawnSide, type FaceProps } from "./CardFace";
import { CopiesStepper } from "./CopiesStepper";
import type { RowCopies } from "./useRowCopies";
import type { DeckSide } from "./deckViewPrefs";
import { useInView } from "./useInView";

interface Props extends FaceProps {
  /** Text under the card: its name and copy number. */
  caption: string;
  /** Copies the tile stands for: more than one draws a stack. */
  copies: number;
  /** The selected card: marked and scrolled into view. */
  selected: boolean;
  /** Takes Tab focus: the selected tile, else the first one. */
  tabStop: boolean;
  onSelect(index: number): void;
  onOpen(index: number): void;
  /** Double click: edit the template with this card. */
  onEdit(index: number): void;
  /** Right click: the card's menu at that point. */
  onMenu(index: number, at: { x: number; y: number }): void;
  side: DeckSide;
  /** Copy count of the row: a − ×N + on hover and when selected, if the table can be edited. */
  rowCopies: RowCopies;
  /** What is wrong with the card, shown as a mark with the list as its tooltip. */
  problems: string[] | undefined;
  /** The card has its own edits over the template. */
  edited: boolean;
  /** What the card's back shows; none = the deck has no back. */
  back: DrawnSide | undefined;
}

/** The sides a tile shows, left to right; null = a back that does not exist. */
function shownSides(side: DeckSide, face: DrawnSide, back: DrawnSide | undefined) {
  if (side === "face") return [face];
  if (side === "back") return [back ?? null];
  return [face, back ?? null];
}

/** Grey card-sized box in place of a missing back. */
function NoBack({ aspect }: { aspect: string }) {
  const { t } = useI18n();
  return (
    <div className="deck-noback" style={{ aspectRatio: aspect }} title={t("deck.noBackHint")}>
      {t("deck.noBackShort")}
    </div>
  );
}

/** Corner button that opens the card large; faint until the tile is hovered. */
function OpenButton({ onOpen }: { onOpen(): void }) {
  const { t } = useI18n();
  return (
    <button
      type="button"
      className="deck-open"
      tabIndex={-1}
      aria-label={t("deck.openLarge")}
      title={t("deck.openLargeHint")}
      onClick={(e) => {
        e.stopPropagation();
        onOpen();
      }}
    >
      <Icon of={Maximize2} size={14} />
    </button>
  );
}

/** Marks in the card's top-left corner: problems, then own edits. */
function CardMarks({ problems, edited }: { problems: string[] | undefined; edited: boolean }) {
  const { t } = useI18n();
  if (!problems && !edited) return null;
  return (
    <span className="deck-marks">
      {problems && (
        <span
          className="deck-mark problem"
          role="img"
          aria-label={problems.join("\n")}
          title={problems.join("\n")}
        >
          <Icon of={TriangleAlert} size={12} />
        </span>
      )}
      {edited && (
        <span
          className="deck-mark edited"
          role="img"
          aria-label={t("deck.ownEdits")}
          title={t("deck.ownEdits")}
        >
          <Icon of={PencilLine} size={12} />
        </span>
      )}
    </span>
  );
}

/** A stack of copies is drawn behind every shown side, so face + back read as two stacks. */
function faceClass(stacked: boolean, pair: boolean): string {
  if (!stacked) return "deck-face";
  return pair ? "deck-face deck-stack pair" : "deck-face deck-stack";
}

/** One card of the deck grid; drawn once it scrolls into view. */
export function CardTile(props: Props) {
  const [ref, seen] = useInView<HTMLLIElement>();
  const { card, caption, copies, selected, side, back } = props;
  useEffect(() => {
    if (selected) ref.current?.scrollIntoView?.({ block: "nearest" });
  }, [selected, ref]);
  const face: DrawnSide = { component: card.component, side: "face" };
  const aspect = `${card.component.width} / ${card.component.height}`;
  return (
    <li
      ref={ref}
      className="deck-card"
      data-shape={card.component.shape.kind}
      role="option"
      tabIndex={props.tabStop ? 0 : -1}
      data-index={card.index}
      aria-label={copies > 1 ? `${caption} ×${copies}` : caption}
      aria-selected={selected}
      onClick={() => props.onSelect(card.index)}
      onDoubleClick={() => props.onEdit(card.index)}
      onContextMenu={(e) => {
        e.preventDefault();
        props.onSelect(card.index);
        props.onMenu(card.index, { x: e.clientX, y: e.clientY });
      }}
    >
      <div className={faceClass(copies > 1, side === "both")}>
        {seen &&
          shownSides(side, face, back).map((drawn, i) =>
            drawn ? (
              <CardFace
                key={drawn.side + i}
                card={card}
                base={props.base}
                scope={props.scope}
                drawn={drawn}
              />
            ) : (
              <NoBack key={`none${i}`} aspect={aspect} />
            ),
          )}
        <CardMarks problems={props.problems} edited={props.edited} />
        <OpenButton onOpen={() => props.onOpen(card.index)} />
        {props.rowCopies.editable && (
          <CopiesStepper
            row={card.row}
            copies={props.rowCopies}
            name={caption}
            className="deck-tile-copies"
          />
        )}
      </div>
      <span className="deck-caption" title={caption}>
        <span className="deck-name">{caption}</span>
        {copies > 1 && <span className="deck-copies">×{copies}</span>}
      </span>
    </li>
  );
}
