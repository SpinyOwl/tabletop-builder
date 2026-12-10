import { useState, type ReactNode } from "react";
import { RouterProvider, type createBrowserRouter } from "react-router";
import type { Platform } from "@ttb/platform";
import { I18nProvider } from "../i18n/I18nProvider";
import { PlatformContext } from "../platform/context";
import { ProjectStoreContext } from "../state/context";
import { localFolderLinks, ProjectFoldersContext } from "../state/folderLinks";
import { withFolderSync } from "../state/folderSync";
import { createProjectStore } from "../state/projectStore";
import { localRecentFolders } from "../state/recentFolders";

interface Props {
  platform: Platform;
  router: ReturnType<typeof createBrowserRouter>;
  /** App-wide extras outside the routes, such as the update prompt. */
  children?: ReactNode;
}

/** Platform whose saves also reach linked project folders, plus those links. */
function setUp(platform: Platform) {
  const links = localFolderLinks();
  const sync = withFolderSync(platform, links);
  const recent = localRecentFolders();
  return {
    platform: sync.platform,
    folders: { links, recent, remember: sync.remember, read: sync.read },
    store: createProjectStore(sync.platform),
  };
}

export function AppRoot({ platform: base, router, children }: Props) {
  const [{ platform, folders, store }] = useState(() => setUp(base));
  return (
    <PlatformContext value={platform}>
      <ProjectFoldersContext value={folders}>
        <ProjectStoreContext value={store}>
          <I18nProvider>
            <RouterProvider router={router} />
            {children}
          </I18nProvider>
        </ProjectStoreContext>
      </ProjectFoldersContext>
    </PlatformContext>
  );
}
