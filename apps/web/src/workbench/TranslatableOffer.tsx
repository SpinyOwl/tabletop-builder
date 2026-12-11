import { useState } from "react";
import { setTranslatable, untranslatedTextColumns, type Project } from "@ttb/core";
import { useI18n } from "../i18n/useI18n";

interface Candidate {
  tableId: string;
  columnId: string;
  label: string;
}

/** Text columns of every table that show one value in all languages. */
function candidates(project: Project): Candidate[] {
  return project.tables.flatMap((table) =>
    untranslatedTextColumns(project, table).map((c) => ({
      tableId: table.id,
      columnId: c.id,
      label: `${table.name} · ${c.name}`,
    })),
  );
}

interface Props {
  project: Project;
  update(recipe: (draft: Project) => void): void;
}

/** In the Languages dialog: tick text columns that should get a text per language. */
export function TranslatableOffer({ project, update }: Props) {
  const { t } = useI18n();
  const all = candidates(project);
  const [off, setOff] = useState<ReadonlySet<string>>(new Set());
  if (all.length === 0) return null;
  const picked = all.filter((c) => !off.has(c.columnId));
  const toggle = (id: string) =>
    setOff((s) => (s.has(id) ? new Set([...s].filter((x) => x !== id)) : new Set([...s, id])));
  const apply = () =>
    update((d) => {
      for (const c of picked) {
        const table = d.tables.find((x) => x.id === c.tableId);
        if (table) setTranslatable(table, c.columnId, true, d.defaultLocale);
      }
    });

  return (
    <fieldset className="lang-offer">
      <legend>{t("lang.offer")}</legend>
      {all.map((c) => (
        <label key={c.columnId} className="lang-offer-item">
          <input
            type="checkbox"
            checked={!off.has(c.columnId)}
            onChange={() => toggle(c.columnId)}
          />
          {c.label}
        </label>
      ))}
      <button type="button" className="btn" disabled={picked.length === 0} onClick={apply}>
        {t("lang.offerApply", { count: picked.length })}
      </button>
    </fieldset>
  );
}
