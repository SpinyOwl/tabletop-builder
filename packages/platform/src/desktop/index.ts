import type { Platform } from "../index";
import { createIdbProjectStore } from "../web";
import { createWebAssets } from "../web/opfsAssets";
import { tauriApi, type DesktopApi } from "./api";
import { createDesktopFiles } from "./files";
import { createDesktopFolders } from "./folders";
import { createDesktopOpens } from "./opens";

/**
 * Platform of the Tauri app: native dialogs and project folders by path.
 * Working copies and asset bytes stay in the webview's storage, as on the web.
 */
export function createDesktopPlatform(api: DesktopApi = tauriApi): Platform {
  const store = createIdbProjectStore();
  return {
    kind: "desktop",
    capabilities: {
      watch: true,
      systemFonts: true,
      folders: true,
      saveInPlace: true,
      projectsInFolders: true,
    },
    projects: store,
    assets: createWebAssets(store.assets),
    storage: {
      async estimate() {
        return undefined;
      },
      // The app's own data folder is never evicted.
      async persisted() {
        return true;
      },
      async persist() {
        return true;
      },
    },
    files: createDesktopFiles(api),
    folders: createDesktopFolders(api),
    fonts: {
      listSystemFonts: () => api.fonts.families(),
      async loadSystemFont(face) {
        const postscriptName = await api.fonts.nearest(face);
        return postscriptName
          ? { postscriptName, bytes: await api.fonts.file(postscriptName) }
          : undefined;
      },
    },
    dialogs: {
      confirm: (message) => api.dialog.confirm(message, { kind: "warning" }),
    },
    opens: createDesktopOpens(api),
    window: api.window,
    updates: api.updates,
  };
}
