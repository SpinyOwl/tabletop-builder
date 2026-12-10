import { useState } from "react";
import { shownLocale, type Project, type Table } from "@ttb/core";
import { usePreviewLocale } from "../state/previewLocale";
import { LocaleSwitch } from "../ui/LocaleSwitch";
import { missingCells } from "./cellText";
import { UntranslatedChip } from "./UntranslatedChip";

/** The table's language view: the shown language and the untranslated-rows filter. */
export function useLanguageView(project: Project, table: Table) {
  const { chosen, choose } = usePreviewLocale();
  const [onlyMissing, setOnlyMissing] = useState(false);
  const req = { locale: shownLocale(project, chosen), fallback: project.defaultLocale };
  const missing = table.rows.filter((r) => missingCells(r, table.columns, req) > 0);
  const rows = onlyMissing ? missing : table.rows;
  const tools = (
    <>
      <LocaleSwitch locales={project.locales} value={req.locale} onChange={choose} />
      <UntranslatedChip
        count={missing.length}
        active={onlyMissing}
        onToggle={() => setOnlyMissing((v) => !v)}
      />
    </>
  );
  return { req, rows, tools };
}
