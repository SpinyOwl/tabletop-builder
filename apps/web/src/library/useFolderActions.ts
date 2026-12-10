import { useNavigate } from "react-router";
import type { ProjectSummary } from "@ttb/platform";
import { useI18n } from "../i18n/useI18n";
import { usePlatform } from "../platform/context";
import { useProjectFolders } from "../state/folderLinks";
import {
  loadFolder,
  openProjectFolder,
  refreshFromFolder,
  saveProjectToFolder,
} from "../state/projectFolders";
import type { RecentFolder } from "../state/recentFolders";

/** Library commands for projects kept in folders on disk. */
export function useFolderActions(refresh: () => void, setToast: (message: string) => void) {
  const platform = usePlatform();
  const folders = useProjectFolders();
  const navigate = useNavigate();
  const { t } = useI18n();

  const openFolder = async () => {
    try {
      const loaded = await openProjectFolder(platform, folders);
      if (loaded) navigate(`/p/${loaded.project.id}`);
    } catch (e) {
      setToast(t("library.folderFailed", { error: (e as Error).message }));
    }
  };

  const openLinked = async (p: ProjectSummary) => {
    try {
      if (await refreshFromFolder(platform, folders, p.id)) navigate(`/p/${p.id}`);
      else setToast(t("library.folderDenied", { folder: folders.links.get(p.id)?.name ?? "" }));
    } catch (e) {
      setToast(t("library.folderFailed", { error: (e as Error).message }));
    }
  };

  const saveToFolder = async (p: ProjectSummary) => {
    const project = await platform.projects.load(p.id);
    if (!project) return;
    const confirm = () =>
      platform.dialogs.confirm(t("library.confirmOverwriteFolder", { name: p.name }));
    const folder = await saveProjectToFolder(platform, folders, project, confirm);
    if (!folder) return;
    setToast(t("library.savedToFolder", { name: p.name, folder: folder.name }));
    refresh();
  };

  const openRecent = async ({ folder }: RecentFolder) => {
    try {
      if (!(await platform.folders?.ensureAccess(folder))) {
        setToast(t("library.folderGone", { folder: folder.id }));
        return;
      }
      const loaded = await loadFolder(platform, folders, folder);
      navigate(`/p/${loaded.project.id}`);
    } catch (e) {
      setToast(t("library.folderFailed", { error: (e as Error).message }));
    }
  };

  const forgetRecent = ({ folder }: RecentFolder) => {
    folders.recent.remove(folder.id);
    refresh();
  };

  return { openFolder, openLinked, saveToFolder, openRecent, forgetRecent };
}
