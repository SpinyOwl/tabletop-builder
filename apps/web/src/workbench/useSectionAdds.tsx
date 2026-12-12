import { useState, type ReactNode } from "react";
import type { Project, TreeSection } from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { NewTemplateDialog } from "../project/NewTemplateDialog";
import { useAddResources } from "../project/useAddResources";
import { NewDeckDialog } from "../project/NewDeckDialog";
import { useUploads } from "../resources/useUploads";
import type { MenuEntry } from "../ui/MenuButton";

/**
 * What "+" adds, per tree section, and the dialog a choice may open. The tree
 * header lists every section's entries; a section row lists its own.
 * `onUploaded` runs once uploaded files are in, to show where they went.
 */
export function useSectionAdds(project: Project, onUploaded: (added: readonly unknown[]) => void) {
  const { t } = useI18n();
  const { addDeck, addTemplate, addTable, addCsvTable, addHtml, addCode, addPrintProfile } =
    useAddResources(project.id);
  const { uploadImages, uploadFonts } = useUploads();
  const [dialog, setDialog] = useState<ReactNode>(null);
  const pickTemplate = () =>
    setDialog(
      <NewTemplateDialog
        onPick={(choice) => {
          setDialog(null);
          addTemplate(choice);
        }}
        onClose={() => setDialog(null)}
      />,
    );
  const pickDeck = () =>
    setDialog(
      <NewDeckDialog
        project={project}
        onCreate={(choice) => {
          setDialog(null);
          addDeck(choice);
        }}
        onClose={() => setDialog(null)}
      />,
    );
  const items: Record<TreeSection, MenuEntry[]> = {
    templates: [
      { label: t("tree.addTemplate"), run: pickTemplate },
      { label: t("tree.addHtmlCard"), run: addHtml },
      { label: t("tree.addMarkup"), run: () => addCode("markup") },
      { label: t("tree.addStylesheet"), run: () => addCode("stylesheet") },
    ],
    data: [
      { label: t("tree.addTable"), run: addTable },
      { label: t("tree.addCsvTable"), run: addCsvTable },
      { label: t("tree.uploadImages"), run: () => void uploadImages().then(onUploaded) },
      { label: t("tree.uploadFonts"), run: () => void uploadFonts().then(onUploaded) },
    ],
    build: [{ label: t("tree.addDeck"), run: pickDeck }],
    print: [{ label: t("tree.addPrintProfile"), run: addPrintProfile }],
  };
  /** Every section's entries, a separator between sections. */
  const all = Object.values(items).flatMap((entries, i) =>
    entries.map((entry, j) => (i > 0 && j === 0 ? { ...entry, separated: true } : entry)),
  );
  return { items, all, dialog };
}
