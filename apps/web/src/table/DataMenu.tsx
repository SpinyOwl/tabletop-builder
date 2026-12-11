import { useState, type ReactNode } from "react";
import { Database } from "lucide-react";
import type { Project, Table } from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { MenuButton, type MenuEntry } from "../ui/MenuButton";
import { LanguagesDialog } from "../workbench/LanguagesDialog";
import { useCsvEntries } from "./csvEntries";
import { useTranslationEntries } from "./translationEntries";

interface Props {
  project: Project;
  table: Table;
  /** Language a translator fills in: the shown one. */
  target: string;
  /** Set while the table follows a Google Sheet: refresh instead of import. */
  sheet: { busy: boolean; refresh(): unknown } | null;
  onLinkSheet(): void;
}

/** Marks the first entry of a group with a separator above it. */
const group = (items: MenuEntry[]): MenuEntry[] =>
  items.map((item, i) => (i === 0 ? { ...item, separated: true } : item));

/** «Data ▾»: CSV/XLSX in and out, Google Sheet, translator CSV, project languages. */
export function DataMenu({ project, table, target, sheet, onLinkSheet }: Props) {
  const { t } = useI18n();
  const [dialog, setDialog] = useState<ReactNode>(null);
  const csv = useCsvEntries(project, table, onLinkSheet);
  const translation = useTranslationEntries(project, table, target);
  const source: MenuEntry[] = sheet
    ? [{ label: t("sheet.refresh"), run: () => !sheet.busy && sheet.refresh() }]
    : csv.items;
  const languages: MenuEntry = {
    label: t("tree.languages"),
    run: () => setDialog(<LanguagesDialog onClose={() => setDialog(null)} />),
  };
  return (
    <MenuButton
      icon={Database}
      label={t("table.data")}
      items={[...source, ...group(translation.items), ...group([languages])]}
      after={
        <>
          {csv.after}
          {translation.after}
          {dialog}
        </>
      }
    />
  );
}
