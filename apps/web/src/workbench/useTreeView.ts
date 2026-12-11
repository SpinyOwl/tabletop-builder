import { useMemo } from "react";
import { buildResourceTree, componentType, type Project } from "@ttb/core";
import type { RowLook } from "./ResourceRow";
import { useTokenSetIds } from "./useMenuAdds";

/** What rows need from the project to pick icons and notes. */
function useRowLook(project: Project): RowLook {
  const tokenSets = useTokenSetIds(project);
  const componentTypes = useMemo(
    () => new Map(project.components.map((c) => [c.id, componentType(c)])),
    [project.components],
  );
  return useMemo(() => ({ tokenSets, componentTypes }), [tokenSets, componentTypes]);
}

/** The tree's rows and their look. */
export function useTreeView(project: Project) {
  const nodes = useMemo(() => buildResourceTree(project), [project]);
  const look = useRowLook(project);
  return { nodes, look };
}
