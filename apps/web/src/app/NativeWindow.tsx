import { useEffect, useMemo, useRef } from "react";
import { useStore } from "zustand";
import type { AppWindow } from "@ttb/platform";
import { useI18n } from "../i18n/useI18n";
import { useProjectStore } from "../state/context";
import { useProjectFolders } from "../state/folderLinks";
import { menuCommands, useCommands } from "./commands";
import { nativeMenus, windowTitle } from "./nativeMenus";

const isMac = () => /Mac/.test(navigator.platform);

/** Keeps the desktop window's menu bar and title in step with the app. */
export function NativeWindow({ window: appWindow }: { window: AppWindow }) {
  const { t } = useI18n();
  const sources = useCommands((s) => s.sources);
  const commands = useMemo(() => menuCommands(sources), [sources]);
  const latest = useRef(commands);
  useEffect(() => {
    latest.current = commands;
  }, [commands]);

  const menus = useMemo(
    () =>
      nativeMenus(
        commands,
        {
          app: t("app.title"),
          menus: {
            file: t("menu.file"),
            edit: t("menu.edit"),
            view: t("menu.view"),
            help: t("menu.help"),
          },
          cut: t("menu.cut"),
          copy: t("menu.copy"),
          paste: t("menu.paste"),
          selectAll: t("menu.selectAll"),
          hide: t("menu.hide"),
          quit: t("menu.quit"),
        },
        isMac(),
      ),
    [commands, t],
  );
  // Commands re-register on every edit; rebuild the native menu only when it looks different.
  const shape = JSON.stringify(menus);
  useEffect(() => {
    const run = (id: string) => void latest.current.find((c) => c.id === id)?.run();
    void appWindow.setMenu(JSON.parse(shape), run);
  }, [appWindow, shape]);

  const store = useProjectStore();
  const folders = useProjectFolders();
  const project = useStore(store, (s) => s.project);
  const status = useStore(store, (s) => s.status);
  const title = windowTitle(
    t("app.title"),
    project ? { name: project.name, path: folders.links.get(project.id)?.id, status } : undefined,
  );
  useEffect(() => {
    void appWindow.setTitle(title);
  }, [appWindow, title]);

  return null;
}
