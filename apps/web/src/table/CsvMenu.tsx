import { useState } from "react";
import { FileSpreadsheet } from "lucide-react";
import { applyCsvImport, tableToCsv, type Project, type Table } from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { usePlatform } from "../platform/context";
import { MenuButton } from "../ui/MenuButton";
import { CsvImportDialog } from "./CsvImportDialog";
import { useTableUpdate } from "./useTableUpdate";

const CSV = [".csv", "text/csv"];

/** CSV of the whole table: download it, load a file after a preview, or follow a Google Sheet. */
interface Props {
  project: Project;
  table: Table;
  onLinkSheet(): void;
}

export function CsvMenu({ project, table, onLinkSheet }: Props) {
  const { t } = useI18n();
  const platform = usePlatform();
  const edit = useTableUpdate(table.id);
  const [file, setFile] = useState<{ name: string; text: string } | null>(null);

  const exportCsv = () =>
    platform.files.saveAs(
      `${table.name}.csv`,
      new TextEncoder().encode(tableToCsv(table, project)),
      "text/csv",
    );
  const pickCsv = async () => {
    const [picked] = await platform.files.pick({ accept: CSV });
    if (picked) setFile({ name: picked.name, text: new TextDecoder().decode(picked.data) });
  };

  return (
    <MenuButton
      icon={FileSpreadsheet}
      label="CSV"
      items={[
        { label: t("csv.export"), run: exportCsv },
        { label: t("csv.import"), run: pickCsv },
        { label: t("sheet.linkMenu"), run: onLinkSheet, separated: true },
      ]}
      after={
        file && (
          <CsvImportDialog
            project={project}
            table={table}
            fileName={file.name}
            text={file.text}
            onClose={() => setFile(null)}
            onApply={(plan) => {
              edit((tb) =>
                applyCsvImport(tb, plan, {
                  kind: "csv",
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
