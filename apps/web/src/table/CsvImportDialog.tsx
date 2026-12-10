import { useState } from "react";
import {
  planCsvImport,
  type CsvImportMode,
  type CsvImportPlan,
  type Project,
  type Table,
} from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { Dialog } from "../ui/Dialog";

interface Props {
  project: Project;
  table: Table;
  fileName: string;
  text: string;
  onApply(plan: CsvImportPlan): void;
  onClose(): void;
}

const MODES: CsvImportMode[] = ["merge", "replace"];

/** Shows what a CSV import would add, change and remove before it is applied. */
export function CsvImportDialog({ project, table, fileName, text, onApply, onClose }: Props) {
  const { t } = useI18n();
  const [mode, setMode] = useState<CsvImportMode>("merge");
  const plan = planCsvImport(table, text, project, mode);
  const newColumns = plan.columns.length - table.columns.length;

  return (
    <Dialog title={t("csv.importTitle", { file: fileName })} onClose={onClose}>
      <fieldset className="choices">
        {MODES.map((m) => (
          <label key={m} className="choice">
            <input type="radio" name="csv-mode" checked={mode === m} onChange={() => setMode(m)} />
            <strong>{t(`csv.mode.${m}`)}</strong>
            <span className="muted">{t(`csv.mode.${m}.hint`)}</span>
          </label>
        ))}
      </fieldset>
      <p role="status">
        {t("csv.report", {
          added: plan.added,
          changed: plan.changed,
          removed: plan.removed.length,
          columns: newColumns,
        })}
      </p>
      <div className="actions">
        <button type="button" className="btn" onClick={onClose}>
          {t("common.cancel")}
        </button>
        <button type="button" className="btn primary" onClick={() => onApply(plan)}>
          {t("csv.apply")}
        </button>
      </div>
    </Dialog>
  );
}
