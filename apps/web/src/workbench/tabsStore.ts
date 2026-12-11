import { useCallback } from "react";
import { useNavigate } from "react-router";
import { create } from "zustand";
import { readSetting, writeSetting } from "../app/settings";
import { closeTab, openTab, type Tab } from "./tabs";

interface TabsState {
  projectId: string | null;
  tabs: Tab[];
  /** Loads the remembered tabs of a project. */
  load(projectId: string): void;
  open(path: string, pin: boolean): void;
  /** Closes a tab; returns the path to show next when the active tab closed. */
  close(path: string, active: string): string | undefined;
  /** Drops tabs whose resource no longer exists. */
  keep(isOpenable: (path: string) => boolean): void;
}

const storageKey = (projectId: string) => `tabs.${projectId}`;

function readTabs(projectId: string): Tab[] {
  try {
    const value: unknown = JSON.parse(readSetting(storageKey(projectId)) ?? "[]");
    return Array.isArray(value) ? (value as Tab[]).filter((t) => typeof t.path === "string") : [];
  } catch {
    return [];
  }
}

/** Open editor tabs of the current project, remembered per project. */
export const useTabs = create<TabsState>((set, get) => {
  const save = (tabs: Tab[]) => {
    const { projectId } = get();
    if (projectId) writeSetting(storageKey(projectId), JSON.stringify(tabs));
    set({ tabs });
  };
  return {
    projectId: null,
    tabs: [],
    load: (projectId) => {
      if (get().projectId !== projectId) set({ projectId, tabs: readTabs(projectId) });
    },
    open: (path, pin) => save(openTab(get().tabs, path, pin)),
    close: (path, active) => {
      const { tabs, next } = closeTab(get().tabs, path, active);
      save(tabs);
      return next;
    },
    keep: (isOpenable) => {
      const tabs = get().tabs;
      if (tabs.every((t) => isOpenable(t.path))) return;
      save(tabs.filter((t) => isOpenable(t.path)));
    },
  };
});

/** Shows a project path in a tab (kept unless `pin` is false) and navigates to it. */
export function useOpenTab(projectId: string) {
  const navigate = useNavigate();
  return useCallback(
    (path: string, pin = true) => {
      if (path) useTabs.getState().open(path, pin);
      void navigate(`/p/${projectId}/${path}`);
    },
    [navigate, projectId],
  );
}
