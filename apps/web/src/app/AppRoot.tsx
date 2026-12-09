import { RouterProvider, type createBrowserRouter } from "react-router";
import type { Platform } from "@ttb/platform";
import { I18nProvider } from "../i18n/I18nProvider";
import { PlatformContext } from "../platform/context";

interface Props {
  platform: Platform;
  router: ReturnType<typeof createBrowserRouter>;
}

export function AppRoot({ platform, router }: Props) {
  return (
    <PlatformContext value={platform}>
      <I18nProvider>
        <RouterProvider router={router} />
      </I18nProvider>
    </PlatformContext>
  );
}
