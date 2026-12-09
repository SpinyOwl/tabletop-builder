import { useRef, useState, type MouseEvent } from "react";
import { Link } from "react-router";
import { Download, Ellipsis, Folder, FolderInput, Trash2 } from "lucide-react";
import type { ProjectSummary } from "@ttb/platform";
import { useI18n } from "../i18n/useI18n";
import { formatDate } from "../ui/format";
import { Icon } from "../ui/Icon";
import { useDismiss } from "../ui/useDismiss";
import { ProjectThumb } from "./ProjectThumb";

interface Props {
  project: ProjectSummary;
  /** Name of the folder on disk the project is kept in. */
  folder?: string | undefined;
  /** Opens a project kept in a folder; plain projects open through the link. */
  onOpenFolder(p: ProjectSummary): void;
  onDownload(p: ProjectSummary): void;
  /** Absent when the platform cannot write folders. */
  onSaveToFolder?: ((p: ProjectSummary) => void) | undefined;
  onDelete(p: ProjectSummary): void;
}

export function ProjectCard({ project: p, folder, onOpenFolder, ...actions }: Props) {
  const { t, locale } = useI18n();
  const open = (e: MouseEvent) => {
    if (!folder) return;
    e.preventDefault();
    onOpenFolder(p);
  };
  return (
    <li className="pcard">
      <Link to={`/p/${p.id}`} className="pcard-link" onClick={open}>
        <ProjectThumb id={p.id} />
        <span className="pcard-info">
          <strong>{p.name}</strong>
          <span className="muted">
            {t("library.counts", { components: p.components, decks: p.decks })} ·{" "}
            {t("library.updated", { date: formatDate(p.updatedAt, locale) })}
          </span>
          {folder && (
            <span className="muted pcard-folder">
              <Icon of={Folder} size={12} />
              {t("library.inFolder", { folder })}
            </span>
          )}
        </span>
      </Link>
      <CardMenu project={p} {...actions} />
    </li>
  );
}

type MenuProps = Pick<Props, "project" | "onDownload" | "onSaveToFolder" | "onDelete">;

function CardMenu({ project, onDownload, onSaveToFolder, onDelete }: MenuProps) {
  const name = project.name;
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useDismiss(root, open, () => setOpen(false));
  const run = (action: (p: ProjectSummary) => void) => () => {
    setOpen(false);
    action(project);
  };
  return (
    <div className="menu-root pcard-menu" ref={root}>
      <button
        type="button"
        className="icon-btn"
        title={t("library.actions", { name })}
        aria-label={t("library.actions", { name })}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <Icon of={Ellipsis} />
      </button>
      {open && (
        <div className="menu" role="menu" aria-label={name}>
          <button type="button" role="menuitem" className="menu-item" onClick={run(onDownload)}>
            <Icon of={Download} size={14} />
            {t("library.export")}
          </button>
          {onSaveToFolder && (
            <button
              type="button"
              role="menuitem"
              className="menu-item"
              onClick={run(onSaveToFolder)}
            >
              <Icon of={FolderInput} size={14} />
              {t("library.saveToFolder")}
            </button>
          )}
          <button
            type="button"
            role="menuitem"
            className="menu-item danger"
            onClick={run(onDelete)}
          >
            <Icon of={Trash2} size={14} />
            {t("common.delete")}
          </button>
        </div>
      )}
    </div>
  );
}
