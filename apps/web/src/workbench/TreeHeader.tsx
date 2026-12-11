import { useState, type ReactNode } from "react";
import { useNavigate } from "react-router";
import { ChevronsDownUp, Ellipsis, Plus, type LucideIcon } from "lucide-react";
import type { Project } from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { usePlatform } from "../platform/context";
import { NewComponentDialog } from "../project/NewComponentDialog";
import { useAddResources } from "../project/useAddResources";
import { exportProjectFile } from "../state/files";
import { Icon } from "../ui/Icon";
import { MenuButton } from "../ui/MenuButton";
import { LanguagesDialog } from "./LanguagesDialog";
import { TRANSLATIONS_TAB } from "./tabs";

function IconButton({
  icon,
  label,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  onClick(): void;
}) {
  return (
    <button type="button" className="icon-btn" aria-label={label} title={label} onClick={onClick}>
      <Icon of={icon} />
    </button>
  );
}

/** Project name with Add, Collapse all and the project menu (overview, download, grouping). */
export function TreeHeader({
  project,
  onCollapseAll,
  groupByType,
}: {
  project: Project;
  onCollapseAll(): void;
  /** Whether components sit under a row per type, and how to switch it. */
  groupByType: { on: boolean; toggle(): void };
}) {
  const { t } = useI18n();
  const platform = usePlatform();
  const navigate = useNavigate();
  const { addDeck, addComponent, addTranslations, addCsvTable, addHtml, addCode } = useAddResources(
    project.id,
  );
  const [dialog, setDialog] = useState<ReactNode>(null);
  const pickComponent = () =>
    setDialog(
      <NewComponentDialog
        onPick={(choice) => {
          setDialog(null);
          addComponent(choice);
        }}
        onClose={() => setDialog(null)}
      />,
    );
  return (
    <div className="wb-section-head">
      <h2 className="label tree-title" title={project.name}>
        {project.name}
      </h2>
      <MenuButton
        iconOnly
        icon={Plus}
        label={t("tree.add")}
        items={[
          { label: t("tree.addComponent"), run: pickComponent },
          { label: t("tree.addHtmlCard"), run: addHtml },
          { label: t("tree.addMarkup"), run: () => addCode("markup") },
          { label: t("tree.addStylesheet"), run: () => addCode("stylesheet") },
          { label: t("tree.addDeck"), run: addDeck },
          { label: t("tree.addCsvTable"), run: addCsvTable },
          { label: t("tree.addTranslations"), run: addTranslations },
        ]}
      />
      <IconButton icon={ChevronsDownUp} label={t("tree.collapseAll")} onClick={onCollapseAll} />
      <MenuButton
        iconOnly
        icon={Ellipsis}
        label={t("tree.projectMenu")}
        items={[
          { label: t("tree.overview"), run: () => navigate(`/p/${project.id}`) },
          {
            label: t("tree.languages"),
            run: () => setDialog(<LanguagesDialog onClose={() => setDialog(null)} />),
          },
          {
            label: t("translations.title"),
            run: () => navigate(`/p/${project.id}/${TRANSLATIONS_TAB}`),
          },
          { label: t("library.export"), run: () => exportProjectFile(platform, project) },
          {
            label: t("tree.groupByType"),
            run: groupByType.toggle,
            checked: groupByType.on,
            separated: true,
          },
        ]}
      />
      {dialog}
    </div>
  );
}
