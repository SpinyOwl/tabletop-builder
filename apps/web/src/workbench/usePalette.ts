import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { buildResourceTree, type Project } from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { RESOURCE_TABS } from "../resources/resourceTabs";
import { useProjectStore } from "../state/context";
import { resourceRows, type PaletteItem } from "./paletteItems";
import { editorPath } from "./tabs";
import { useTabs } from "./tabsStore";
import { categoriesByKey } from "./useTreeDrag";

/** Ctrl+K (Cmd+K) opens the palette; its items are the project's resources and commands. */
export function usePalette(project: Project, toggleProblems: () => void) {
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
    const resources = resourceRows(nodes).flatMap((node) => {
      const path = node.ref && editorPath(node.ref);
      const category = categories.get(node.key);
      if (path === undefined || !category) return [];
      return [{ key: node.key, label: node.label, hint: t(`tree.${category}`), run: go(path) }];
    });
    const command = (key: string, label: string, run: () => void): PaletteItem => ({
      key: `command:${key}`,
      label,
      hint: t("palette.command"),
      run,
    });
    return [
      ...resources,
      command("overview", t("workbench.overview"), go("")),
      ...RESOURCE_TABS.map((tab) => command(tab, t(`tree.${tab}`), go(`resources/${tab}`))),
      command("problems", t("problems.title"), toggleProblems),
      command("undo", t("editor.undo"), () => store.getState().undo()),
      command("redo", t("editor.redo"), () => store.getState().redo()),
    ];
  }, [project, t, navigate, store, toggleProblems]);

  return { open, show: () => setOpen(true), close: () => setOpen(false), items };
}
