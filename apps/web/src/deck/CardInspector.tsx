import type { DeckCard, LocaleRequest, Project, Table } from "@ttb/core";
import { Ellipsis } from "lucide-react";
import { Section } from "../editor/fields";
import { useI18n } from "../i18n/useI18n";
import { useTableActions } from "../table/useTableActions";
import { MenuButton } from "../ui/MenuButton";
import { CopiesStepper } from "./CopiesStepper";
import { COPY_ACTIONS, type CardAction, type CardActionId } from "./deckCardActions";
import type { RowCopies } from "./useRowCopies";
import { RowFields } from "./RowFields";
import { Hint } from "../ui/Hint";

interface Props {
  project: Project;
  table: Table;
  card: DeckCard;
  /** Copies of the card's row in the deck. */
  copies: number;
  /** Cards in the deck. */
  total: number;
  caption: string;
  req: LocaleRequest;
  actions: CardAction[];
  rowCopies: RowCopies;
  problems: string[] | undefined;
}

/** Shown as buttons; the other actions go in the ⋯ menu. */
const JUMPS: CardActionId[] = ["edit", "editCard", "row"];

/** The card's jumps to the editor and the table, then a menu with the rest. */
function CardActions({ actions }: { actions: CardAction[] }) {
  const { t } = useI18n();
  const jumps = actions.filter((a) => JUMPS.includes(a.id));
  const rest = actions
    .filter((a) => !JUMPS.includes(a.id) && !COPY_ACTIONS.includes(a.id))
    .map((a) => ({ ...a, separated: false }));
  return (
    <div className="deck-card-actions">
      {jumps.map((a) => (
        <button
          key={a.id}
          type="button"
          className="btn small"
          title={a.hint && `${a.label} (${a.hint})`}
          onClick={() => void a.run()}
        >
          {a.label}
        </button>
      ))}
      <MenuButton icon={Ellipsis} label={t("deck.cardActions")} items={rest} iconOnly />
    </div>
  );
}

/** Sidebar of the selected deck card: where it is in the deck, and its row's cells. */
export function CardInspector(props: Props) {
  const { project, table, card, copies, total, caption, req, actions, rowCopies, problems } = props;
  const { t } = useI18n();
  const tableActions = useTableActions(project, table, req.locale);
  const linked = table.source.kind === "gsheet";
  return (
    <div className="inspector">
      <Section title={t("deck.card")}>
        <div className="deck-card-info">
          <strong>{caption}</strong>
          <span className="muted">
            {t("deck.cardPlace", { index: card.index, total })}
            {copies > 1 && ` · ${t("deck.copyOf", { copy: card.copy, copies })}`}
          </span>
          <span className="muted">{t("deck.cardTemplate", { name: card.component.name })}</span>
        </div>
        {rowCopies.editable && (
          <label className="deck-copies-field">
            <span>{t("deck.copies")}</span>
            <CopiesStepper row={card.row} copies={rowCopies} name={caption} />
          </label>
        )}
        {problems && (
          <ul className="deck-card-problems" aria-label={t("deck.problems")}>
            {problems.map((text) => (
              <li key={text}>{text}</li>
            ))}
          </ul>
        )}
        <CardActions actions={actions} />
      </Section>
      <Section title={t("deck.rowData")} summary={table.name}>
        <RowFields
          table={table}
          row={card.row}
          req={req}
          actions={tableActions}
          readOnly={linked}
        />
        <Hint
          className="deck-hint"
          text={linked ? t("deck.rowLinked") : t("deck.rowHint", { table: table.name })}
        />
      </Section>
    </div>
  );
}
