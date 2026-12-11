import { useMemo } from "react";
import { buildResourceTree, COMPONENT_TYPE_ORDER, componentType, type Project } from "@ttb/core";
import type { RowLook } from "./ResourceRow";
import { useTokenSetIds } from "./useMenuAdds";
import { useStoredFlag } from "./useStoredFlag";

/** What rows need from the project to pick icons and notes. */
function useRowLook(project: Project, grouped: boolean): RowLook {
  const tokenSets = useTokenSetIds(project);
  const componentTypes = useMemo(
    () => new Map(project.components.map((c) => [c.id, componentType(c)])),
    [project.components],
  );
  return useMemo(
    () => ({ tokenSets, componentTypes, typeNotes: !grouped }),
    [tokenSets, componentTypes, grouped],
  );
}

/** The group-by-type switch; turning it on opens the components and every type row. */
function useGroupByType(setExpanded: (key: string, open: boolean) => void) {
  const [grouped, setGrouped] = useStoredFlag("tree.groupByType", false);
  const toggle = () => {
    if (!grouped) {
      setExpanded("category:components", true);
      for (const type of COMPONENT_TYPE_ORDER) setExpanded(`type:${type}`, true);
    }
    setGrouped(!grouped);
  };
  return { on: grouped, toggle };
}

/** The tree's rows, their look and the group-by-type switch, remembered between visits. */
export function useTreeView(project: Project, setExpanded: (key: string, open: boolean) => void) {
  const groupByType = useGroupByType(setExpanded);
  const nodes = useMemo(
    () => buildResourceTree(project, { groupComponentsByType: groupByType.on }),
    [project, groupByType.on],
  );
  const look = useRowLook(project, groupByType.on);
  return { nodes, look, groupByType };
}
