import { useEffect, type MouseEvent } from "react";
import { useLocation, useNavigate } from "react-router";
import type { Project } from "@ttb/core";
import { LayoutDashboard, X, type LucideIcon } from "lucide-react";
import { useI18n } from "../i18n/useI18n";
import { resourceTabAt } from "../resources/resourceTabs";
import { Icon } from "../ui/Icon";
import { cycleTab, resourceAt, tabTitle } from "./tabs";
import { useTabs } from "./tabsStore";
import { CATEGORY_ICONS, RESOURCE_ICONS } from "./treeIcons";

/** Path of the work area inside the project, as tabs store it. */
function activePath(pathname: string, projectId: string): string {
  return pathname.slice(`/p/${projectId}`.length).replace(/^\/|\/$/g, "");
}

/** Kind icon of a tab: the overview, a resource editor or a resource tab. */
function tabIcon(path: string): LucideIcon {
  const ref = resourceAt(path);
  if (ref) return RESOURCE_ICONS[ref.kind];
  const tab = resourceTabAt(path);
  return tab ? CATEGORY_ICONS[tab] : LayoutDashboard;
}

/** Open editors of the project; follows the URL, so every tab keeps its own link. */
export function TabBar({ project }: { project: Project }) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const active = activePath(useLocation().pathname, project.id);
  const { tabs, load, open, close, keep } = useTabs();
  const go = (path: string) =>
    void navigate(path ? `/p/${project.id}/${path}` : `/p/${project.id}`);

  useEffect(() => load(project.id), [load, project.id]);
  useEffect(() => keep((path) => tabTitle(project, path, t) !== undefined), [keep, project, t]);
  useEffect(() => open(active, false), [open, active, project.id]);

  const closeAndFollow = (path: string) => {
    const next = close(path, active);
    if (next !== undefined) go(next);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey || e.altKey)) return;
      if (e.key.toLowerCase() === "w") {
        e.preventDefault();
        closeAndFollow(active);
      } else if (e.key === "Tab" && e.ctrlKey) {
        e.preventDefault();
        const next = cycleTab(tabs, active, e.shiftKey ? -1 : 1);
        if (next !== undefined) go(next);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const onAuxClick = (e: MouseEvent, path: string) => {
    if (e.button === 1) closeAndFollow(path);
  };

  return (
    <div className="wb-tabs" role="tablist" aria-label={t("workbench.tabs")}>
      {tabs.map((tab) => (
        <div
          key={tab.path}
          role="tab"
          aria-selected={tab.path === active}
          tabIndex={tab.path === active ? 0 : -1}
          className={tab.pinned ? "wb-tab" : "wb-tab preview"}
          onClick={() => go(tab.path)}
          onDoubleClick={() => open(tab.path, true)}
          onAuxClick={(e) => onAuxClick(e, tab.path)}
        >
          <Icon of={tabIcon(tab.path)} size={14} />
          <span className="wb-tab-title">{tabTitle(project, tab.path, t)}</span>
          <button
            type="button"
            className="icon-btn"
            aria-label={t("workbench.closeTab")}
            onClick={(e) => {
              e.stopPropagation();
              closeAndFollow(tab.path);
            }}
          >
            <Icon of={X} size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}
