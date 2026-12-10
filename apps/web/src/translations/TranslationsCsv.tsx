import { useState } from "react";
import { FileSpreadsheet } from "lucide-react";
import { applyProjectTextsCsv, projectTextsCsv, type Project } from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { usePlatform } from "../platform/context";
import { useProjectStore } from "../state/context";
import { MenuButton } from "../ui/MenuButton";

const CSV = [".csv", "text/csv"];

/** One CSV of every project text for a translator: download it, load it back. */
export function TranslationsCsv({ project }: { project: Project }) {
  const { t } = useI18n();
  const platform = usePlatform();
  const store = useProjectStore();
  const [note, setNote] = useState<string | null>(null);

  const exportCsv = () =>
    platform.files.saveAs(
      `${project.name} – ${t("translations.fileName")}.csv`,
      new TextEncoder().encode(projectTextsCsv(project)),
      "text/csv",
    );
  const importCsv = async () => {
    const [picked] = await platform.files.pick({ accept: CSV });
    if (!picked) return;
    const text = new TextDecoder().decode(picked.data);
    let result = { written: 0, unknown: 0 };
    store.getState().update((draft) => void (result = applyProjectTextsCsv(draft, text)));
    setNote(t("translations.imported", result));
  };

  return (
    <MenuButton
      icon={FileSpreadsheet}
      label="CSV"
      items={[
        { label: t("translations.exportCsv"), run: exportCsv },
        { label: t("translations.importCsv"), run: importCsv },
      ]}
      after={
        note && (
          <span className="muted" role="status">
            {note}
          </span>
        )
      }
    />
  );
}
