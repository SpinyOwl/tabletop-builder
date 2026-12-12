import { create } from "zustand";
import { applyPatches, enablePatches, produceWithPatches, type Patch } from "immer";
import type { Project } from "@ttb/core";
import type { Platform } from "@ttb/platform";
import { withDerivedEdits } from "./derivedEdits";

enablePatches();

export type SaveStatus = "idle" | "pending" | "saving" | "saved" | "error";

interface HistoryEntry {
  patches: Patch[];
  inverse: Patch[];
}

interface ProjectState {
  project: Project | null;
  status: SaveStatus;
  error: string | null;
  past: HistoryEntry[];
  future: HistoryEntry[];
  open(project: Project): void;
  /**
   * Replaces the open document with one read back from disk. Undo history is
   * dropped, as its steps may no longer apply; `unsaved` schedules a save for
   * edits the new document still carries.
   */
  reload(project: Project, unsaved: boolean): void;
  /** Flushes a pending save and unloads the document. */
  close(): Promise<void>;
  /**
   * Applies a mutation (immer recipe), records it for undo and schedules an
   * autosave. Inside a transaction all updates become one undo step.
   */
  update(recipe: (draft: Project) => void): void;
  /** Starts grouping updates (e.g. a drag) into one undo step. */
  begin(): void;
  /** Ends the current group. */
  commit(): void;
  undo(): void;
  redo(): void;
}

export const AUTOSAVE_DELAY_MS = 400;
const HISTORY_LIMIT = 200;

/**
 * The open document with undo/redo built on immer patches (the same patches
 * can later drive collaboration). Autosave writes it to the platform store
 * shortly after every change; there is no Save button.
 */
export function createProjectStore(platform: Platform) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let tx: HistoryEntry | null = null;

  return create<ProjectState>()((set, get) => {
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

    const schedule = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => void flush(), AUTOSAVE_DELAY_MS);
    };

    const pushHistory = (entry: HistoryEntry) => {
      if (!entry.patches.length) return;
      set((s) => ({ past: [...s.past.slice(-HISTORY_LIMIT + 1), entry], future: [] }));
    };

    return {
      project: null,
      status: "idle",
      error: null,
      past: [],
      future: [],
      open(project) {
        tx = null;
        set({ project, status: "idle", error: null, past: [], future: [] });
      },
      reload(project, unsaved) {
        tx = null;
        set({ project, past: [], future: [], ...(unsaved ? { status: "pending" } : {}) });
        if (unsaved) schedule();
      },
      async close() {
        if (timer) {
          clearTimeout(timer);
          await flush();
        }
        tx = null;
        set({ project: null, status: "idle", past: [], future: [] });
      },
      update(recipe) {
        const current = get().project;
        if (!current) return;
        const [produced, ownPatches, ownInverse] = produceWithPatches(current, (d) => {
          recipe(d);
        });
        if (!ownPatches.length) return;
        const edit = { project: produced, patches: ownPatches, inverse: ownInverse };
        const { project: next, patches, inverse } = withDerivedEdits(current, edit);
        const stamped = { ...next, updatedAt: new Date().toISOString() };
        set({ project: stamped, status: "pending" });
        if (tx) {
          tx.patches.push(...patches);
          tx.inverse.unshift(...inverse);
        } else pushHistory({ patches, inverse });
        schedule();
      },
      begin() {
        tx = { patches: [], inverse: [] };
      },
      commit() {
        if (tx) pushHistory(tx);
        tx = null;
      },
      undo() {
        const { project, past, future } = get();
        const entry = past[past.length - 1];
        if (!project || !entry) return;
        set({
          project: applyPatches(project, entry.inverse),
          past: past.slice(0, -1),
          future: [...future, entry],
          status: "pending",
        });
        schedule();
      },
      redo() {
        const { project, past, future } = get();
        const entry = future[future.length - 1];
        if (!project || !entry) return;
        set({
          project: applyPatches(project, entry.patches),
          past: [...past, entry],
          future: future.slice(0, -1),
          status: "pending",
        });
        schedule();
      },
    };
  });
}

export type ProjectStoreHook = ReturnType<typeof createProjectStore>;
