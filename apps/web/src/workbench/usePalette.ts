import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { buildResourceTree, type Project } from "@ttb/core";
import {
  Languages,
  LayoutDashboard,
  Printer,
  Redo2,
  TriangleAlert,
  Undo2,
  type LucideIcon,
} from "lucide-react";
import { useI18n } from "../i18n/useI18n";
import { RESOURCE_TABS } from "../resources/resourceTabs";
import { useProjectStore } from "../state/context";
import { resourceRows, type PaletteItem } from "./paletteItems";
import { editorPath, TRANSLATIONS_TAB } from "./tabs";
import { useTabs } from "./tabsStore";
import { categoriesByKey } from "./useTreeDrag";
import { CATEGORY_ICONS, RESOURCE_ICONS } from "./treeIcons";

/** Ctrl+K (Cmd+K) opens the palette; its items are the project's resources and commands. */
export function usePalette(project: Project, toggleProblems: () => void, openExport: () => void) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const store = useProjectStore();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== "k") return;
      e.preventDefault();
      setOpen((was) => !was);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const items = useMemo((): PaletteItem[] => {
    const go = (path: string) => () => {
      useTabs.getState().open(path, false);
      void navigate(`/p/${project.id}/${path}`);
    };
    const nodes = buildResourceTree(project);
    const categories = categoriesByKey(nodes);
    const resources = resourceRows(nodes).flatMap((node): PaletteItem[] => {
      const path = node.ref && editorPath(node.ref);
      const category = categories.get(node.key);
      if (!node.ref || path === undefined || !category) return [];
      const icon = RESOURCE_ICONS[node.ref.kind];
      const hint = t(`tree.${category}`);
      return [{ key: node.key, label: node.label, group: "resources", icon, hint, run: go(path) }];
    });
    const command = (
      key: string,
      label: string,
      icon: LucideIcon,
      run: () => void,
      hint?: string,
    ): PaletteItem => ({ key: `command:${key}`, label, group: "commands", icon, hint, run });
    return [
      ...resources,
      command("overview", t("workbench.overview"), LayoutDashboard, go("")),
      ...RESOURCE_TABS.map((tab) =>
        command(tab, t(`tree.${tab}`), CATEGORY_ICONS[tab], go(`resources/${tab}`)),
      ),
      command("translations", t("translations.title"), Languages, go(TRANSLATIONS_TAB)),
      command("problems", t("problems.title"), TriangleAlert, toggleProblems),
      command("export", t("print.export"), Printer, openExport, "Ctrl+P"),
      command("undo", t("editor.undo"), Undo2, () => store.getState().undo(), "Ctrl+Z"),
      command("redo", t("editor.redo"), Redo2, () => store.getState().redo(), "Ctrl+Shift+Z"),
    ];
  }, [project, t, navigate, store, toggleProblems, openExport]);

  return { open, show: () => setOpen(true), close: () => setOpen(false), items };
}
