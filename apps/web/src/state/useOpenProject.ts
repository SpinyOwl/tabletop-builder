import { useEffect, useState } from "react";
import { useStore } from "zustand";
import type { Project } from "@ttb/core";
import { usePlatform } from "../platform/context";
import { useProjectStore } from "./context";

/** Loads a project into the document store while the calling page is mounted. */
export function useOpenProject(projectId: string): { project: Project | null; missing: boolean } {
  const platform = usePlatform();
  const store = useProjectStore();
  const project = useStore(store, (s) => s.project);
  const [missingId, setMissingId] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    const current = store.getState().project;
    if (current?.id === projectId) return;
    void platform.projects.load(projectId).then((p) => {
      if (!alive) return;
      if (p) store.getState().open(p);
      else setMissingId(projectId);
    });
    return () => {
      alive = false;
    };
  }, [platform, projectId, store]);

  return {
    project: project?.id === projectId ? project : null,
    missing: missingId === projectId,
  };
}
