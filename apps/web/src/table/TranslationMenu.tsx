import { useRef, useState } from "react";
import { Languages } from "lucide-react";
import { applyTranslationCsv, translationCsv, type Project, type Table } from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { usePlatform } from "../platform/context";
import { Toast } from "../ui/Toast";
import { Icon } from "../ui/Icon";
import { useDismiss } from "../ui/useDismiss";
import { useTableUpdate } from "./useTableUpdate";

interface Props {
  project: Project;
  table: Table;
  /** Language a translator fills in: the shown one. */
  target: string;
}

const csvBytes = (text: string) => new TextEncoder().encode(text);

/** Hands the table's texts to a translator as CSV for one language, and reads them back. */
export function TranslationMenu({ project, table, target }: Props) {
  const { t } = useI18n();
  const platform = usePlatform();
  const [note, setNote] = useState<string | null>(null);
  const edit = useTableUpdate(table.id);
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useDismiss(root, open, () => setOpen(false));
  const source = project.defaultLocale;
  if (target === source || !table.columns.some((c) => c.translatable)) return null;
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
  const item = (label: string, run: () => unknown) => (
    <button
      type="button"
      role="menuitem"
      className="menu-item"
      onClick={() => {
        setOpen(false);
        void run();
      }}
    >
      {label}
    </button>
  );

  return (
    <div className="menu-root" ref={root}>
      <button
        type="button"
        className="btn small"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <Icon of={Languages} size={14} />
        {t("table.translation", { code })}
      </button>
      {open && (
        <div className="menu" role="menu" aria-label={t("table.translation", { code })}>
          {item(t("table.exportTranslation", { code }), exportCsv)}
          {item(t("table.importTranslation", { code }), importCsv)}
        </div>
      )}
      {note && <Toast message={note} onDone={() => setNote(null)} />}
    </div>
  );
}
