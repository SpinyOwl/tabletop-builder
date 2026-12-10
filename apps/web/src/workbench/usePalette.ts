import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { buildResourceTree, type Project } from "@ttb/core";
import { ChevronRight, Languages, LayoutDashboard, type LucideIcon } from "lucide-react";
import { menuCommands, shortcutLabel, useCommands, type AppCommand } from "../app/commands";
import { useI18n } from "../i18n/useI18n";
import { RESOURCE_TABS } from "../resources/resourceTabs";
import { resourceRows, type PaletteItem } from "./paletteItems";
import { editorPath, TRANSLATIONS_TAB } from "./tabs";
import { useTabs } from "./tabsStore";
import { categoriesByKey } from "./useTreeDrag";
import { CATEGORY_ICONS, RESOURCE_ICONS } from "./treeIcons";

/** A menu command as a palette item. */
function paletteCommand(c: AppCommand): PaletteItem {
  return {
    key: `command:${c.id}`,
    label: c.label,
    group: "commands",
    icon: c.icon ?? ChevronRight,
    hint: c.shortcut && shortcutLabel(c.shortcut),
    run: () => {
      // Leave the palette's search field, so that e.g. Undo undoes the project.
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      void c.run();
    },
  };
}

/**
 * Ctrl+K (Cmd+K) opens the palette; its items are the project's resources,
 * places to go and the app's menu commands.
 */
export function usePalette(project: Project) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const sources = useCommands((s) => s.sources);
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
    ): PaletteItem => ({
      key: `command:${key}`,
      label,
      group: "commands",
      icon,
      run,
    });
    return [
      ...resources,
      command("overview", t("workbench.overview"), LayoutDashboard, go("")),
      ...RESOURCE_TABS.map((tab) =>
        command(tab, t(`tree.${tab}`), CATEGORY_ICONS[tab], go(`resources/${tab}`)),
      ),
      command("translations", t("translations.title"), Languages, go(TRANSLATIONS_TAB)),
      ...menuCommands(sources)
        .filter((c) => !c.menuOnly && !c.disabled)
        .map(paletteCommand),
    ];
  }, [project, t, navigate, sources]);

  const show = useCallback(() => setOpen(true), []);
  const close = useCallback(() => setOpen(false), []);
  return { open, show, close, items };
}
