import { useRef, useState } from "react";
import { Link } from "react-router";
import { Download, Ellipsis, Trash2 } from "lucide-react";
import type { ProjectSummary } from "@ttb/platform";
import { useI18n } from "../i18n/useI18n";
import { formatDate } from "../ui/format";
import { Icon } from "../ui/Icon";
import { useDismiss } from "../ui/useDismiss";
import { ProjectThumb } from "./ProjectThumb";

interface Props {
  project: ProjectSummary;
  onDownload(p: ProjectSummary): void;
  onDelete(p: ProjectSummary): void;
}

export function ProjectCard({ project: p, onDownload, onDelete }: Props) {
  const { t, locale } = useI18n();
  return (
    <li className="pcard">
      <Link to={`/p/${p.id}`} className="pcard-link">
        <ProjectThumb id={p.id} />
        <span className="pcard-info">
          <strong>{p.name}</strong>
          <span className="muted">
            {t("library.counts", { components: p.components, decks: p.decks })} ·{" "}
            {t("library.updated", { date: formatDate(p.updatedAt, locale) })}
          </span>
        </span>
      </Link>
      <CardMenu name={p.name} onDownload={() => onDownload(p)} onDelete={() => onDelete(p)} />
    </li>
  );
}

function CardMenu({
  name,
  onDownload,
  onDelete,
}: {
  name: string;
  onDownload(): void;
  onDelete(): void;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useDismiss(root, open, () => setOpen(false));
  const run = (action: () => void) => () => {
    setOpen(false);
    action();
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
