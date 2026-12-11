import { useState, type ReactNode } from "react";
import type { DeckSources, Project } from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { Dialog } from "../ui/Dialog";

/** What the dialog creates: a deck name and where its template and table come from. */
export interface DeckChoice {
  name: string;
  sources: DeckSources;
}

/** Select value for "make a new sample one". */
const NEW = "";

function SourceSelect(props: {
  label: string;
  newLabel: string;
  options: readonly { id: string; name: string }[];
  value: string;
  onChange(id: string): void;
}): ReactNode {
  return (
    <label className="f-row">
      <span>{props.label}</span>
      <select value={props.value} onChange={(e) => props.onChange(e.target.value)}>
        <option value={NEW}>{props.newLabel}</option>
        {props.options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.name}
          </option>
        ))}
      </select>
    </label>
  );
}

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
        <label className="f-row">
          <span>{t("deck.name")}</span>
          <input value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <SourceSelect
          label={t("deck.template")}
          newLabel={t("deck.newTemplate")}
          options={project.templates}
          value={template}
          onChange={setTemplate}
        />
        <SourceSelect
          label={t("deck.table")}
          newLabel={t("deck.newTable")}
          options={project.tables}
          value={table}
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
