import { useMemo } from "react";
import { useNavigate } from "react-router";
import { useStore } from "zustand";
import type { Project } from "@ttb/core";
import {
  FileArchive,
  PanelLeft,
  PanelRight,
  Printer,
  Redo2,
  Search,
  TriangleAlert,
  Undo2,
  X,
} from "lucide-react";
import { useRegisterCommands, type AppCommand } from "../app/commands";
import { useI18n } from "../i18n/useI18n";
import { usePlatform } from "../platform/context";
import { useProjectStore } from "../state/context";
import { exportProjectFile } from "../state/files";

interface Actions {
  openExport(): void;
  showPalette(): void;
  toggleExplorer(): void;
  toggleProperties(): void;
  toggleProblems(): void;
}

/** True while the caret is in a text field: its own undo comes before the project's. */
function editingText(): boolean {
  const el = document.activeElement;
  return (
    el instanceof HTMLInputElement ||
    el instanceof HTMLTextAreaElement ||
    (el instanceof HTMLElement && el.isContentEditable)
  );
}

/** The open project's menu commands: save as .ttb, export, close, undo/redo, panels. */
export function useWorkbenchCommands(project: Project, actions: Actions) {
  const { t } = useI18n();
  const platform = usePlatform();
  const navigate = useNavigate();
  const store = useProjectStore();
  const canUndo = useStore(store, (s) => s.past.length > 0);
  const canRedo = useStore(store, (s) => s.future.length > 0);
  const { openExport, showPalette, toggleExplorer, toggleProperties, toggleProblems } = actions;

  const commands = useMemo((): AppCommand[] => {
    const history = (redo: boolean) => () => {
      // A menu click leaves focus where it was: undo typing in the field first.
      if (editingText()) document.execCommand(redo ? "redo" : "undo");
      else if (redo) store.getState().redo();
      else store.getState().undo();
    };
    return [
      {
        id: "file.pack",
        menu: "file",
        label: t("menu.pack"),
        icon: FileArchive,
        separated: true,
        nativeShortcut: "CmdOrCtrl+Shift+S",
        run: () => exportProjectFile(platform, project),
      },
      {
        id: "file.export",
        menu: "file",
        label: t("print.export"),
        icon: Printer,
        shortcut: "CmdOrCtrl+P",
        run: openExport,
      },
      {
        id: "file.close",
        menu: "file",
        label: t("project.close"),
        icon: X,
        separated: true,
        nativeShortcut: "CmdOrCtrl+W",
        run: () => navigate("/"),
      },
      {
        id: "edit.undo",
        menu: "edit",
        label: t("editor.undo"),
        icon: Undo2,
        shortcut: "CmdOrCtrl+Z",
        disabled: !canUndo,
        run: history(false),
      },
      {
        id: "edit.redo",
        menu: "edit",
        label: t("editor.redo"),
        icon: Redo2,
        shortcut: "CmdOrCtrl+Shift+Z",
        disabled: !canRedo,
        run: history(true),
      },
      {
        id: "edit.find",
        menu: "edit",
        label: t("palette.title"),
        icon: Search,
        shortcut: "CmdOrCtrl+K",
        separated: true,
        menuOnly: true,
        run: showPalette,
      },
      {
        id: "view.explorer",
        menu: "view",
        label: t("menu.explorer"),
        icon: PanelLeft,
        shortcut: "CmdOrCtrl+B",
        run: toggleExplorer,
      },
      {
        id: "view.properties",
        menu: "view",
        label: t("workbench.properties"),
        icon: PanelRight,
        shortcut: "CmdOrCtrl+Alt+B",
        run: toggleProperties,
      },
      {
        id: "view.problems",
        menu: "view",
        label: t("problems.title"),
        icon: TriangleAlert,
        run: toggleProblems,
      },
    ];
  }, [
    t,
    platform,
    project,
    navigate,
    store,
    canUndo,
    canRedo,
    openExport,
    showPalette,
    toggleExplorer,
    toggleProperties,
    toggleProblems,
  ]);
  useRegisterCommands("workbench", commands);
}
