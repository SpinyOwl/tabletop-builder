import { useState } from "react";
import { applyCsvImport, tableToCsv, type Project, type Table } from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { usePlatform } from "../platform/context";
import type { MenuEntry } from "../ui/MenuButton";
import { CsvImportDialog } from "./CsvImportDialog";
import { pickTableFile, type TableFile } from "./tableFile";
import { useTableUpdate } from "./useTableUpdate";

/** «Data» menu entries for the whole table: download a CSV, load a CSV/XLSX after a preview, follow a Google Sheet. */
export function useCsvEntries(project: Project, table: Table, onLinkSheet: () => void) {
  const { t } = useI18n();
  const platform = usePlatform();
  const edit = useTableUpdate(table.id);
  const [file, setFile] = useState<TableFile | null>(null);

  const exportCsv = () =>
    platform.files.saveAs(
      `${table.name}.csv`,
      new TextEncoder().encode(tableToCsv(table, project)),
      "text/csv",
    );
  const pickFile = async () => setFile((await pickTableFile(platform)) ?? null);

  const items: MenuEntry[] = [
    { label: t("csv.export"), run: exportCsv },
    { label: t("csv.import"), run: pickFile },
    { label: t("sheet.linkMenu"), run: onLinkSheet },
  ];
  const after = file && (
    <CsvImportDialog
      project={project}
      table={table}
      file={file}
      onClose={() => setFile(null)}
      onApply={(plan) => {
        edit((tb) =>
          applyCsvImport(tb, plan, {
            kind: file.kind,
            fileName: file.name,
            importedAt: new Date().toISOString(),
          }),
        );
        setFile(null);
      }}
    />
  );
  return { items, after };
}
