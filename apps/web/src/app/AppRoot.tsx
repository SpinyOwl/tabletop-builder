import { useState } from "react";
import { RouterProvider, type createBrowserRouter } from "react-router";
import type { Platform } from "@ttb/platform";
import { I18nProvider } from "../i18n/I18nProvider";
import { PlatformContext } from "../platform/context";
import { ProjectStoreContext } from "../state/context";
import { localFolderLinks, ProjectFoldersContext } from "../state/folderLinks";
import { withFolderSync } from "../state/folderSync";
import { createProjectStore } from "../state/projectStore";

interface Props {
  platform: Platform;
  router: ReturnType<typeof createBrowserRouter>;
}

/** Platform whose saves also reach linked project folders, plus those links. */
function setUp(platform: Platform) {
  const links = localFolderLinks();
  const sync = withFolderSync(platform, links);
  return {
    platform: sync.platform,
    folders: { links, remember: sync.remember },
    store: createProjectStore(sync.platform),
  };
}

export function AppRoot({ platform: base, router }: Props) {
  const [{ platform, folders, store }] = useState(() => setUp(base));
  return (
    <PlatformContext value={platform}>
      <ProjectFoldersContext value={folders}>
        <ProjectStoreContext value={store}>
          <I18nProvider>
            <RouterProvider router={router} />
          </I18nProvider>
        </ProjectStoreContext>
      </ProjectFoldersContext>
    </PlatformContext>
  );
}
