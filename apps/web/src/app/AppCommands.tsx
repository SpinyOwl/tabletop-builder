import { useCallback, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { FileArchive, FolderOpen, Info, Keyboard, Plus } from "lucide-react";
import { useI18n } from "../i18n/useI18n";
import { useHotkeys } from "../keymap/useHotkeys";
import { useFolderActions } from "../library/useFolderActions";
import { usePlatform } from "../platform/context";
import { pickAndImport } from "../state/files";
import { useProjectFolders } from "../state/folderLinks";
import { Toast } from "../ui/Toast";
import { AboutDialog } from "./about/AboutDialog";
import { useRegisterCommands, type AppCommand } from "./commands";

const noop = () => undefined;

/** Menu commands available everywhere: projects in the File menu, hotkeys and About in Help. */
export function AppCommands() {
  const { t } = useI18n();
  const platform = usePlatform();
  const folders = useProjectFolders();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [about, setAbout] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const clearToast = useCallback(() => setToast(null), []);
  const { openFolder, openRecent } = useFolderActions(noop, setToast);

  const commands = useMemo((): AppCommand[] => {
    const importFile = async () => {
      try {
        const last = (await pickAndImport(platform)).at(-1);
        if (last) navigate(`/p/${last.project.id}`);
      } catch (e) {
        setToast(t("library.importFailed", { error: (e as Error).message }));
      }
    };
    const recent = platform.capabilities.projectsInFolders ? folders.recent.list() : [];
    return [
      {
        id: "file.new",
        menu: "file",
        label: t("menu.newProject"),
        icon: Plus,
        nativeShortcut: "CmdOrCtrl+N",
        run: () => navigate("/?new"),
      },
      ...(platform.folders
        ? [
            {
              id: "file.openFolder",
              menu: "file",
              label: t("menu.openFolder"),
              icon: FolderOpen,
              nativeShortcut: "CmdOrCtrl+O",
              run: openFolder,
            } satisfies AppCommand,
          ]
        : []),
      {
        id: "file.import",
        menu: "file",
        label: t("menu.import"),
        icon: FileArchive,
        run: importFile,
      },
      ...recent.map((entry): AppCommand => ({
        id: `file.recent:${entry.folder.id}`,
        menu: "file",
        submenu: t("menu.recent"),
        label: `${entry.name} — ${entry.folder.id}`,
        menuOnly: true,
        run: () => openRecent(entry),
      })),
      {
        id: "help.hotkeys",
        menu: "help",
        label: t("keys.title"),
        icon: Keyboard,
        hotkey: "app.hotkeys",
        run: () => navigate("/keys"),
      },
      {
        id: "help.about",
        menu: "help",
        label: t("menu.about"),
        icon: Info,
        run: () => setAbout(true),
      },
    ];
    // The recent folders change when a project opens, i.e. with the location.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [t, platform, folders, navigate, openFolder, openRecent, pathname]);
  useRegisterCommands("app", commands);
  useHotkeys({ "app.hotkeys": () => void navigate("/keys") });

  return (
    <>
      {about && <AboutDialog onClose={() => setAbout(false)} />}
      {toast && <Toast message={toast} onDone={clearToast} />}
    </>
  );
}
