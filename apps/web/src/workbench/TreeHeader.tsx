import { useRef, useState, type ReactNode } from "react";
import { useNavigate } from "react-router";
import { ChevronsDownUp, Ellipsis, Plus, type LucideIcon } from "lucide-react";
import type { Project } from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { usePlatform } from "../platform/context";
import { NewComponentDialog } from "../project/NewComponentDialog";
import { useAddResources } from "../project/useAddResources";
import { exportProjectFile } from "../state/files";
import { Icon } from "../ui/Icon";
import { useDismiss } from "../ui/useDismiss";
import { LanguagesDialog } from "./LanguagesDialog";

interface MenuItem {
  label: string;
  run(): unknown;
}

/** Icon button that opens a short menu below it. */
function HeaderMenu({
  icon,
  label,
  items,
}: {
  icon: LucideIcon;
  label: string;
  items: MenuItem[];
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useDismiss(root, open, () => setOpen(false));
  return (
    <div className="menu-root" ref={root}>
      <button
        type="button"
        className="icon-btn"
        aria-label={label}
        title={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <Icon of={icon} />
      </button>
      {open && (
        <div className="menu tree-head-menu" role="menu" aria-label={label}>
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              className="menu-item"
              onClick={() => {
                setOpen(false);
                void item.run();
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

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

/** Project name with Add, Collapse all and the project menu (overview, download). */
export function TreeHeader({
  project,
  onCollapseAll,
}: {
  project: Project;
  onCollapseAll(): void;
}) {
  const { t } = useI18n();
  const platform = usePlatform();
  const navigate = useNavigate();
  const { addDeck, addComponent, addTranslations } = useAddResources(project.id);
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
      <HeaderMenu
        icon={Plus}
        label={t("tree.add")}
        items={[
          { label: t("tree.addComponent"), run: pickComponent },
          { label: t("tree.addDeck"), run: addDeck },
          { label: t("tree.addTranslations"), run: addTranslations },
        ]}
      />
      <IconButton icon={ChevronsDownUp} label={t("tree.collapseAll")} onClick={onCollapseAll} />
      <HeaderMenu
        icon={Ellipsis}
        label={t("tree.projectMenu")}
        items={[
          { label: t("tree.overview"), run: () => navigate(`/p/${project.id}`) },
          {
            label: t("tree.languages"),
            run: () => setDialog(<LanguagesDialog onClose={() => setDialog(null)} />),
          },
          { label: t("library.export"), run: () => exportProjectFile(platform, project) },
        ]}
      />
      {dialog}
    </div>
  );
}
