import { parseProject, type Project } from "@ttb/core";
import type { Platform } from "./index";
import { createMemoryFolders } from "./memoryFolders";
import { byRecent, summarize } from "./summary";

/** In-memory platform for tests and storybook-like previews. */
export function createMemoryPlatform(): Platform {
  const projects = new Map<string, string>();
  const assets = new Map<string, Uint8Array>();
  return {
    kind: "web",
    capabilities: {
      watch: false,
      systemFonts: false,
      folders: true,
      saveInPlace: false,
      projectsInFolders: false,
    },
    projects: {
      async list() {
        return [...projects.values()]
          .map((json) => summarize(JSON.parse(json) as Project))
          .sort(byRecent);
      },
      async load(id) {
        const json = projects.get(id);
        return json ? parseProject(JSON.parse(json)) : undefined;
      },
      async save(project) {
        projects.set(project.id, JSON.stringify(project));
      },
      async remove(id) {
        projects.delete(id);
      },
    },
    assets: {
      async get(id) {
        return assets.get(id);
      },
      async put(id, data) {
        assets.set(id, data);
      },
      async has(id) {
        return assets.has(id);
      },
    },
    storage: {
      async estimate() {
        return undefined;
      },
      async persisted() {
        return false;
      },
      async persist() {
        return false;
      },
    },
    files: {
      async pick() {
        return [];
      },
      async saveAs() {
        // Nothing to save to in memory; tests assert on the store instead.
      },
    },
    folders: createMemoryFolders(),
    fonts: {
      async listSystemFonts() {
        return [];
      },
    },
    dialogs: {
      async confirm() {
        return true;
      },
    },
  };
}
