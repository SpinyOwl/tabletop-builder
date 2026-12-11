import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate } from "react-router";
import { ChevronDown, Printer, Search } from "lucide-react";
import { useStore } from "zustand";
import type { Project } from "@ttb/core";
import { useTitleSlot } from "../app/titleSlot";
import { useI18n } from "../i18n/useI18n";
import { useHotkeyLabel } from "../keymap/useHotkeyLabel";
import { usePlatform } from "../platform/context";
import { useProjectStore } from "../state/context";
import { exportProjectFile } from "../state/files";
import { Icon } from "../ui/Icon";
import { useDismiss } from "../ui/useDismiss";
import { HistoryButtons } from "./HistoryButtons";

interface Props {
  project: Project;
  onSearch(): void;
  onExport(): void;
}

/** The open project's part of the title bar: path, project menu, save state, search, export, undo. */
export function TitleBarContent({ project, onSearch, onExport }: Props) {
  const slot = useTitleSlot();
  const { t } = useI18n();
  const status = useStore(useProjectStore(), (s) => s.status);
  const paletteKey = useHotkeyLabel("app.palette");
  const exportKey = useHotkeyLabel("app.export");
  if (!slot) return null;
  return createPortal(
    <>
      <nav className="tb-crumbs" aria-label={t("workbench.path")}>
        <Link to="/">{t("workbench.projects")}</Link>
        <span aria-hidden>/</span>
        <ProjectMenu project={project} />
        <span className="tb-save" data-status={status} aria-live="polite">
          {t(`save.${status}`)}
        </span>
      </nav>
      <button type="button" className="tb-search" onClick={onSearch} data-tour="search">
        <Icon of={Search} size={14} />
        <span className="grow">{t("palette.title")}</span>
        {paletteKey && <kbd>{paletteKey}</kbd>}
      </button>
      <HistoryButtons />
      <button
        type="button"
        className="btn small"
        title={exportKey}
        onClick={onExport}
        data-tour="export"
      >
        <Icon of={Printer} size={14} />
        {t("print.export")}
      </button>
    </>,
    slot,
  );
}

function ProjectMenu({ project }: { project: Project }) {
  const { t } = useI18n();
  const platform = usePlatform();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useDismiss(root, open, () => setOpen(false));
  const run = (command: () => unknown) => () => {
    setOpen(false);
    void command();
  };
  return (
    <div className="menu-root" ref={root}>
      <button
        type="button"
        className="tb-project"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        {project.name}
        <Icon of={ChevronDown} size={14} />
      </button>
      {open && (
        <div className="menu tb-menu" role="menu" aria-label={project.name}>
          <button
            type="button"
            role="menuitem"
            className="menu-item"
            onClick={run(() => exportProjectFile(platform, project))}
          >
            {t("library.export")}
          </button>
          <button
            type="button"
            role="menuitem"
            className="menu-item"
            onClick={run(() => navigate("/"))}
          >
            {t("project.close")}
          </button>
        </div>
      )}
    </div>
  );
}
