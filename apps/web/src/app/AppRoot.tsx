import { useState } from "react";
import { RouterProvider, type createBrowserRouter } from "react-router";
import type { Platform } from "@ttb/platform";
import { I18nProvider } from "../i18n/I18nProvider";
import { PlatformContext } from "../platform/context";
import { ProjectStoreContext } from "../state/context";
import { createProjectStore } from "../state/projectStore";

interface Props {
  platform: Platform;
  router: ReturnType<typeof createBrowserRouter>;
}

export function AppRoot({ platform, router }: Props) {
  const [store] = useState(() => createProjectStore(platform));
  return (
    <PlatformContext value={platform}>
      <ProjectStoreContext value={store}>
        <I18nProvider>
          <RouterProvider router={router} />
        </I18nProvider>
      </ProjectStoreContext>
    </PlatformContext>
  );
}
