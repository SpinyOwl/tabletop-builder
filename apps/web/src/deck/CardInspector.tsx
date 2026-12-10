import type { DeckCard, LocaleRequest, Project, Table } from "@ttb/core";
import { Section } from "../editor/fields";
import { useI18n } from "../i18n/useI18n";
import { useTableActions } from "../table/useTableActions";
import { RowFields } from "./RowFields";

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
}

/** Sidebar of the selected deck card: where it is in the deck, and its row's cells. */
export function CardInspector({ project, table, card, copies, total, caption, req }: Props) {
  const { t } = useI18n();
  const actions = useTableActions(project, table, req.locale);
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
      </Section>
      <Section title={t("deck.rowData")} summary={table.name}>
        <RowFields table={table} row={card.row} req={req} actions={actions} readOnly={linked} />
        <p className="muted deck-hint">
          {linked ? t("deck.rowLinked") : t("deck.rowHint", { table: table.name })}
        </p>
      </Section>
    </div>
  );
}
