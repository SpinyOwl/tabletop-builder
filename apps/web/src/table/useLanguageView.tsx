import { useState } from "react";
import { shownLocale, untranslatedTextColumns, type Project, type Table } from "@ttb/core";
import { usePreviewLocale } from "../state/previewLocale";
import { LocaleSwitch } from "../ui/LocaleSwitch";
import { missingCells } from "./cellText";
import { UntranslatedChip } from "./UntranslatedChip";

/**
 * The table's language view: the shown language, the untranslated-rows filter
 * and the text columns that show one value in every language.
 */
export function useLanguageView(project: Project, table: Table) {
  const { chosen, choose } = usePreviewLocale();
  const [onlyMissing, setOnlyMissing] = useState(false);
  const req = { locale: shownLocale(project, chosen), fallback: project.defaultLocale };
  const missing = table.rows.filter((r) => missingCells(r, table.columns, req) > 0);
  const rows = onlyMissing ? missing : table.rows;
  const translated = table.columns.some((c) => c.translatable);
  const same = req.locale === req.fallback ? [] : untranslatedTextColumns(project, table);
  const tools = translated && (
    <>
      <LocaleSwitch locales={project.locales} value={req.locale} onChange={choose} labelled />
      <UntranslatedChip
        count={missing.length}
        active={onlyMissing}
        onToggle={() => setOnlyMissing((v) => !v)}
      />
    </>
  );
  return { req, rows, tools, same };
}
