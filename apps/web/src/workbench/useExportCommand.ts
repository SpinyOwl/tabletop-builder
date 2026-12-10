import { useCallback, useEffect } from "react";
import { useLocation, useNavigate } from "react-router";
import { createPrintProfile, type Project } from "@ttb/core";
import { useProjectStore } from "../state/context";
import { activePath, resourceAt } from "./tabs";
import { useTabs } from "./tabsStore";

/** What the open tab would print: its deck or component; nothing for other tabs. */
function exportedHere(path: string): string | undefined {
  const ref = resourceAt(path);
  if (ref?.kind === "deck" || ref?.kind === "component") return `${ref.kind}:${ref.id}`;
  return undefined;
}

/**
 * "Export" (title bar, palette, Ctrl+P / Cmd+P): opens the first print profile
 * set to print the open deck or component, making a profile if there is none.
 */
export function useExportCommand(project: Project): () => void {
  const navigate = useNavigate();
  const store = useProjectStore();
  const { pathname } = useLocation();

  const openExport = useCallback(() => {
    let profile = project.printProfiles[0];
    if (!profile) {
      const made = createPrintProfile();
      store.getState().update((draft) => void draft.printProfiles.push(made));
      profile = made;
    }
    const path = `p/${profile.id}`;
    const of = exportedHere(activePath(pathname, project.id));
    useTabs.getState().open(path, false);
    void navigate(`/p/${project.id}/${path}${of ? `?of=${of}` : ""}`);
  }, [project, store, pathname, navigate]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.key.toLowerCase() !== "p") return;
      e.preventDefault();
      openExport();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openExport]);

  return openExport;
}
