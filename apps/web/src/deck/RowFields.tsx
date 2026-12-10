import { useState } from "react";
import type { Column, LocaleRequest, Row, Table } from "@ttb/core";
import { Row as FieldRow } from "../editor/fields";
import { useI18n } from "../i18n/useI18n";
import { cellView } from "../table/cellText";
import { parseCellInput } from "../table/gridKeys";
import type { TableActions } from "../table/useTableActions";

interface FieldProps {
  column: Column;
  row: Row;
  req: LocaleRequest;
  readOnly: boolean;
  onCommit(value: ReturnType<typeof parseCellInput>): void;
}

/** One cell as a field: typed text saved on Enter or leaving the field; Esc drops it. */
function CellField({ column, row, req, readOnly, onCommit }: FieldProps) {
  const { t } = useI18n();
  const { text, missing } = cellView(row.cells[column.id], column, req);
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    if (draft !== null && draft !== text) onCommit(parseCellInput(draft, column));
    setDraft(null);
  };
  const label = column.translatable ? `${column.name} · ${req.locale.toUpperCase()}` : column.name;
  return (
    <FieldRow label={label}>
      <input
        value={draft ?? text}
        readOnly={readOnly || column.type === "image"}
        placeholder={missing ? t("deck.noTranslation") : undefined}
        className={missing ? "deck-missing" : undefined}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") commit();
          if (e.key === "Escape") setDraft(null);
        }}
      />
    </FieldRow>
  );
}

interface Props {
  table: Table;
  row: Row;
  req: LocaleRequest;
  actions: Pick<TableActions, "setCell">;
  /** A table that follows a Google Sheet is edited there. */
  readOnly: boolean;
}

/** Every cell of a deck card's row, editable in the preview language. */
export function RowFields({ table, row, req, actions, readOnly }: Props) {
  return (
    <>
      {table.columns.map((column) => (
        <CellField
          key={`${row.id}:${column.id}:${req.locale}`}
          column={column}
          row={row}
          req={req}
          readOnly={readOnly}
          onCommit={(value) => actions.setCell(row.id, column.id, value)}
        />
      ))}
    </>
  );
}
