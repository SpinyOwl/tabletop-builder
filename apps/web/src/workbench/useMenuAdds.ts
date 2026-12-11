import { useNavigate } from "react-router";
import type { Project, ResourceRef } from "@ttb/core";
import { editorPath } from "./tabs";
import { useTabs } from "./tabsStore";
import type { useResourceActions } from "./useResourceActions";

type Actions = ReturnType<typeof useResourceActions>;

/** Tree menu commands that add a resource (a variant, a token set) and open it in a pinned tab. */
export function useMenuAdds(project: Project, actions: Actions) {
  const navigate = useNavigate();
  const openAdded = (ref: ResourceRef | undefined) => {
    if (!ref) return;
    const path = editorPath(ref)!;
    useTabs.getState().open(path, true);
    void navigate(`/p/${project.id}/${path}`);
  };
  const addVariant = (baseId: string, baseName: string) => {
    const id = actions.addComponentVariant(baseId, baseName);
    openAdded(id === undefined ? undefined : { kind: "component", id });
  };
  const addTokenSet = (tableId: string, tableName: string) => {
    const id = actions.addTokenSetFor(tableId, tableName);
    openAdded(id === undefined ? undefined : { kind: "deck", id });
  };
  return { addVariant, addTokenSet };
}
