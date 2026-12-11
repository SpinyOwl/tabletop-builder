import { useState, type ReactNode } from "react";
import { useNavigate } from "react-router";
import { ChevronsDownUp, Ellipsis, Plus, type LucideIcon } from "lucide-react";
import type { Project } from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { usePlatform } from "../platform/context";
import { exportProjectFile } from "../state/files";
import { Icon } from "../ui/Icon";
import { MenuButton, type MenuEntry } from "../ui/MenuButton";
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

/** Project name with Add, Collapse all and the project menu (overview, languages, download). */
export function TreeHeader({
  project,
  adds,
  onCollapseAll,
}: {
  project: Project;
  /** Every section's "+" entries. */
  adds: MenuEntry[];
  onCollapseAll(): void;
}) {
  const { t } = useI18n();
  const platform = usePlatform();
  const navigate = useNavigate();
  const [dialog, setDialog] = useState<ReactNode>(null);
  return (
    <div className="wb-section-head">
      <h2 className="label tree-title" title={project.name}>
        {project.name}
      </h2>
      <MenuButton iconOnly icon={Plus} label={t("tree.add")} items={adds} />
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
        ]}
      />
      {dialog}
    </div>
  );
}
