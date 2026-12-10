import type { OpenRequest, OpenRequests } from "../index";
import type { DesktopApi } from "./api";
import { folderRef } from "./folders";
import { baseName, joinPath, parentPath, stemName } from "./paths";

const isProjectFile = (path: string) => path.toLowerCase().endsWith(".ttb");

async function toRequest({ fs }: DesktopApi, path: string): Promise<OpenRequest> {
  if (!isProjectFile(path)) return { kind: "folder", folder: folderRef(path) };
  return {
    kind: "projectFile",
    name: baseName(path),
    data: await fs.readFile(path),
    beside: folderRef(joinPath(parentPath(path), stemName(path))),
  };
}

/**
 * Files and folders from launch arguments, a second launch (the app runs
 * once) or a double-click on a .ttb. The Rust side queues the paths and lets
 * the webview read them; here they are taken and read.
 */
export function createDesktopOpens(api: DesktopApi): OpenRequests {
  return {
    subscribe(listener) {
      let live = true;
      const drain = async () => {
        for (const path of await api.opens.take()) {
          if (live) listener(await toRequest(api, path));
        }
      };
      const stop = api.opens.onQueued(() => void drain());
      void stop.then(drain);
      return () => {
        live = false;
        void stop.then((unlisten) => unlisten());
      };
    },
  };
}
