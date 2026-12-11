import { useCallback, useEffect, useMemo, useRef } from "react";
import { useLocation } from "react-router";
import { FileCode } from "lucide-react";
import type { Project, ResourceRef } from "@ttb/core";
import { useRegisterCommands, type AppCommand } from "../app/commands";
import { useI18n } from "../i18n/useI18n";
import { useHotkeys } from "../keymap/useHotkeys";
import { counterpartPath } from "./sourceFiles";
import { activePath, editorPath } from "./tabs";
import { useOpenTab } from "./tabsStore";

/** Opens the text of a resource's file (a category's file for variables, icons, keywords). */
export function useOpenSource(project: Project) {
  const openPath = useOpenTab(project.id);
  return (ref: ResourceRef) => {
    const editor = editorPath(ref);
    const path = editor === undefined ? undefined : counterpartPath(project, editor);
    if (path) openPath(path);
  };
}

/**
 * Ctrl+U and the View menu switch the active tab between its editor and the
 * text of the file behind it.
 */
export function useSourceCommand(project: Project) {
  const { t } = useI18n();
  const openPath = useOpenTab(project.id);
  const active = activePath(useLocation().pathname, project.id);
  // A switch shows its tab only once the new page renders; a second press
  // before that must start from the tab being opened, not the one on screen.
  const pending = useRef<{ from: string; to: string }>(undefined);
  useEffect(() => {
    pending.current = undefined;
  }, [active]);
  // Found on use: it writes the project's files, too much for every edit.
  const toggle = useCallback(() => {
    const shown = pending.current?.from === active ? pending.current.to : active;
    const target = counterpartPath(project, shown);
    // Nothing to switch to: let the key press go on.
    if (target === undefined) return false;
    pending.current = { from: active, to: target };
    openPath(target);
    return true;
  }, [openPath, project, active]);
  useHotkeys({ "source.toggle": toggle });

  const commands = useMemo(
    (): AppCommand[] => [
      {
        id: "view.source",
        menu: "view",
        label: t("source.toggle"),
        icon: FileCode,
        hotkey: "source.toggle",
        separated: true,
        run: toggle,
      },
    ],
    [t, toggle],
  );
  useRegisterCommands("source", commands);
}
