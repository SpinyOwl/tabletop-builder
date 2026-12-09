import { create } from "zustand";
import { produce } from "immer";
import type { Project } from "@ttb/core";
import type { Platform } from "@ttb/platform";

export type SaveStatus = "idle" | "pending" | "saving" | "saved" | "error";

interface ProjectState {
  project: Project | null;
  status: SaveStatus;
  error: string | null;
  open(project: Project): void;
  /** Flushes a pending save and unloads the document. */
  close(): Promise<void>;
  /** Applies a mutation (immer recipe) and schedules an autosave. */
  update(recipe: (draft: Project) => void): void;
}

export const AUTOSAVE_DELAY_MS = 400;

/**
 * The open document. Autosave writes it to the platform store shortly after
 * every change; there is no Save button.
 */
export function createProjectStore(platform: Platform) {
  let timer: ReturnType<typeof setTimeout> | undefined;

  const store = create<ProjectState>()((set, get) => {
    const flush = async () => {
      timer = undefined;
      const { project } = get();
      if (!project) return;
      set({ status: "saving" });
      try {
        await platform.projects.save(project);
        // A newer edit may have arrived while saving; keep it pending.
        if (!timer) set({ status: "saved", error: null });
      } catch (e) {
        set({ status: "error", error: (e as Error).message });
      }
    };

    return {
      project: null,
      status: "idle",
      error: null,
      open(project) {
        set({ project, status: "idle", error: null });
      },
      async close() {
        if (timer) {
          clearTimeout(timer);
          await flush();
        }
        set({ project: null, status: "idle" });
      },
      update(recipe) {
        const current = get().project;
        if (!current) return;
        const next = produce(current, (d) => {
          recipe(d);
          d.updatedAt = new Date().toISOString();
        });
        set({ project: next, status: "pending" });
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => void flush(), AUTOSAVE_DELAY_MS);
      },
    };
  });
  return store;
}

export type ProjectStoreHook = ReturnType<typeof createProjectStore>;
