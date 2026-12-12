import { useState } from "react";
import type { DeckSources, Project } from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { Row, SelectField } from "../editor/fields";
import { Dialog } from "../ui/Dialog";

/** What the dialog creates: a deck name and where its template and table come from. */
export interface DeckChoice {
  name: string;
  sources: DeckSources;
}

/** Select value for "make a new sample one". */
const NEW = "";

const sourceOptions = (newLabel: string, list: readonly { id: string; name: string }[]) => [
  { value: NEW, label: newLabel },
  ...list.map((o) => ({ value: o.id, label: o.name })),
];

/** Names a new deck and picks an existing template and table for it, or new sample ones. */
export function NewDeckDialog({
  project,
  onCreate,
  onClose,
}: {
  project: Project;
  onCreate(choice: DeckChoice): void;
  onClose(): void;
}) {
  const { t } = useI18n();
  const [name, setName] = useState(`${t("preset.deck")} ${project.decks.length + 1}`);
  const [template, setTemplate] = useState(NEW);
  const [table, setTable] = useState(NEW);
  const orNew = (id: string) => (id === NEW ? undefined : id);
  return (
    <Dialog title={t("deck.new")} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onCreate({
            name: name.trim() || t("preset.deck"),
            sources: { template: orNew(template), table: orNew(table) },
          });
        }}
      >
        <Row label={t("deck.name")}>
          <input value={name} onChange={(e) => setName(e.target.value)} />
        </Row>
        <SelectField
          label={t("deck.template")}
          value={template}
          options={sourceOptions(t("deck.newTemplate"), project.templates)}
          onChange={setTemplate}
        />
        <SelectField
          label={t("deck.table")}
          value={table}
          options={sourceOptions(t("deck.newTable"), project.tables)}
          onChange={setTable}
        />
        <div className="actions">
          <button type="button" className="btn" onClick={onClose}>
            {t("common.cancel")}
          </button>
          <button type="submit" className="btn primary">
            {t("common.create")}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
