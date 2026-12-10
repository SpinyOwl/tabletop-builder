import { useState } from "react";
import { FileSpreadsheet } from "lucide-react";
import { applyCsvImport, tableToCsv, type Project, type Table } from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { usePlatform } from "../platform/context";
import { MenuButton } from "../ui/MenuButton";
import { CsvImportDialog } from "./CsvImportDialog";
import { pickTableFile, type TableFile } from "./tableFile";
import { useTableUpdate } from "./useTableUpdate";

/** CSV of the whole table: download it, load a CSV or XLSX file after a preview, or follow a Google Sheet. */
interface Props {
  project: Project;
  table: Table;
  onLinkSheet(): void;
}

export function CsvMenu({ project, table, onLinkSheet }: Props) {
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

  return (
    <MenuButton
      icon={FileSpreadsheet}
      label="CSV"
      items={[
        { label: t("csv.export"), run: exportCsv },
        { label: t("csv.import"), run: pickFile },
        { label: t("sheet.linkMenu"), run: onLinkSheet, separated: true },
      ]}
      after={
        file && (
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
        )
      }
    />
  );
}
