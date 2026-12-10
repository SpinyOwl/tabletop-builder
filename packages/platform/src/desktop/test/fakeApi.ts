import type { NativeMenu } from "../../index";
import type { DesktopApi } from "../api";

/** In-memory stand-in for the Tauri fs and dialog plugins, for tests. */
export function fakeDesktopApi(files = new Map<string, Uint8Array>()) {
  const picks: (string | string[] | null)[] = [];
  let queued: string[] = [];
  const onQueued = new Set<() => void>();
  const watchers = new Map<string, (event: { paths: string[] }) => void>();
  const isDir = (path: string) => [...files.keys()].some((f) => f.startsWith(`${path}/`));
  const missing = (path: string) => new Error(`No such file or directory: ${path}`);
  const shown = {
    title: "",
    menus: [] as readonly NativeMenu[],
    click: (_id: string) => undefined as unknown,
  };
  const api: DesktopApi = {
    fs: {
      async readDir(path) {
        if (!isDir(path)) throw missing(path);
        const names = new Set<string>();
        for (const f of files.keys()) {
          if (f.startsWith(`${path}/`)) names.add(f.slice(path.length + 1).split("/")[0]!);
        }
        return [...names].map((name) => ({ name, isDirectory: isDir(`${path}/${name}`) }));
      },
      async readFile(path) {
        const data = files.get(path);
        if (!data) throw missing(path);
        return data;
      },
      async writeFile(path, data) {
        files.set(path, data);
      },
      async mkdir() {
        // Folders exist implicitly as path prefixes.
      },
      async remove(path) {
        if (!files.delete(path)) throw missing(path);
      },
      async exists(path) {
        return files.has(path) || isDir(path);
      },
      async watch(path, onEvent) {
        watchers.set(path, onEvent);
        return () => watchers.delete(path);
      },
    },
    dialog: {
      async open() {
        return picks.shift() ?? null;
      },
      async save() {
        const picked = picks.shift();
        return typeof picked === "string" ? picked : null;
      },
      async confirm() {
        return true;
      },
    },
    fonts: {
      async families() {
        return ["Georgia", "Segoe UI"];
      },
      async nearest(face) {
        return face.family === "Georgia" ? (face.weight >= 600 ? "Georgia-Bold" : "Georgia") : null;
      },
      async file(postscriptName) {
        return new TextEncoder().encode(postscriptName);
      },
    },
    window: {
      async setMenu(menus, onItem) {
        shown.menus = menus;
        shown.click = onItem;
      },
      async setTitle(title) {
        shown.title = title;
      },
    },
    updates: {
      async check() {
        return null;
      },
    },
    opens: {
      async take() {
        const taken = queued;
        queued = [];
        return taken;
      },
      async onQueued(callback) {
        onQueued.add(callback);
        return () => onQueued.delete(callback);
      },
    },
  };
  /** Queues what the next open or save dialog returns. */
  const answerDialog = (answer: string | string[] | null) => picks.push(answer);
  /** Queues paths as the Rust side does for a launch or a double-click. */
  const requestOpen = (...paths: string[]) => {
    queued.push(...paths);
    for (const callback of onQueued) callback();
  };
  /** Reports changed paths to whoever watches `root`, as the fs plugin does. */
  const touch = (root: string, ...paths: string[]) => watchers.get(root)?.({ paths });
  return { api, files, answerDialog, requestOpen, touch, window: shown };
}
