import { createContext, use } from "react";
import type { ProjectStoreHook } from "./projectStore";

export const ProjectStoreContext = createContext<ProjectStoreHook | null>(null);

export function useProjectStore(): ProjectStoreHook {
  const s = use(ProjectStoreContext);
  if (!s) throw new Error("useProjectStore must be used inside <ProjectStoreContext>");
  return s;
}
