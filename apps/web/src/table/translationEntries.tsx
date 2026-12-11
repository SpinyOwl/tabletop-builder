import { useState } from "react";
import { applyTranslationCsv, translationCsv, type Project, type Table } from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { usePlatform } from "../platform/context";
import { Toast } from "../ui/Toast";
import type { MenuEntry } from "../ui/MenuButton";
import { useTableUpdate } from "./useTableUpdate";

const csvBytes = (text: string) => new TextEncoder().encode(text);

/**
 * «Data» menu entries that hand the table's texts to a translator as CSV for
 * the shown language, and read them back. None for the default language.
 */
export function useTranslationEntries(project: Project, table: Table, target: string) {
  const { t } = useI18n();
  const platform = usePlatform();
  const [note, setNote] = useState<string | null>(null);
  const edit = useTableUpdate(table.id);
  const source = project.defaultLocale;
  const after = note && <Toast message={note} onDone={() => setNote(null)} />;
  if (target === source || !table.columns.some((c) => c.translatable)) {
    return { items: [] as MenuEntry[], after };
  }
  const code = target.toUpperCase();

  const exportCsv = () =>
    platform.files.saveAs(
      `${table.name}.${target}.csv`,
      csvBytes(translationCsv(table, source, target)),
      "text/csv",
    );
  const importCsv = async () => {
    const [file] = await platform.files.pick({ accept: [".csv", "text/csv"] });
    if (!file) return;
    const text = new TextDecoder().decode(file.data);
    let result = { written: 0, unknownRows: 0 };
    edit((tb) => void (result = applyTranslationCsv(tb, text, target, source)));
    setNote(
      t("table.translationImported", { written: result.written, unknown: result.unknownRows }),
    );
  };
  const items: MenuEntry[] = [
    { label: t("table.exportTranslation", { code }), run: exportCsv },
    { label: t("table.importTranslation", { code }), run: importCsv },
  ];
  return { items, after };
}
