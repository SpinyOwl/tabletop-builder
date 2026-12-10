import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router";
import type { FolderRef, OpenRequest } from "@ttb/platform";
import { useI18n } from "../i18n/useI18n";
import { usePlatform } from "../platform/context";
import { useProjectStore } from "../state/context";
import { useProjectFolders } from "../state/folderLinks";
import type { LoadedFolder } from "../state/folderSync";
import { loadFolder } from "../state/projectFolders";
import { Toast } from "../ui/Toast";
import { UnpackDialog } from "./UnpackDialog";

type ProjectFileRequest = Extract<OpenRequest, { kind: "projectFile" }>;

/**
 * Opens what the OS hands over (desktop): a folder opens at once, a .ttb
 * first asks where to unpack it.
 */
export function OpenRequestHandler() {
  const platform = usePlatform();
  const folders = useProjectFolders();
  const store = useProjectStore();
  const navigate = useNavigate();
  const { t } = useI18n();
  const [file, setFile] = useState<ProjectFileRequest | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const clearToast = useCallback(() => setToast(null), []);

  const show = useCallback(
    async ({ project }: LoadedFolder) => {
      // Flush the open project's pending save before another one replaces it.
      await store.getState().close();
      navigate(`/p/${project.id}`);
    },
    [store, navigate],
  );

  const openFolder = useCallback(
    async (folder: FolderRef) => {
      try {
        await show(await loadFolder(platform, folders, folder));
      } catch (e) {
        setToast(t("library.folderFailed", { error: (e as Error).message }));
      }
    },
    [platform, folders, show, t],
  );

  useEffect(
    () =>
      platform.opens?.subscribe((request) => {
        if (request.kind === "folder") void openFolder(request.folder);
        else setFile(request);
      }),
    [platform, openFolder],
  );

  return (
    <>
      {file && (
        <UnpackDialog
          request={file}
          onClose={() => setFile(null)}
          onOpened={(loaded) => {
            setFile(null);
            void show(loaded);
          }}
        />
      )}
      {toast && <Toast message={toast} onDone={clearToast} />}
    </>
  );
}
