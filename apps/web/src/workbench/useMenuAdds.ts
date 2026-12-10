import { useMemo } from "react";
import { useNavigate } from "react-router";
import { isTokenSet, type Project, type ResourceRef } from "@ttb/core";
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

/** Ids of the decks whose template is a token, for the token icon. */
export function useTokenSetIds(project: Project): ReadonlySet<string> {
  return useMemo(
    () => new Set(project.decks.filter((d) => isTokenSet(project, d)).map((d) => d.id)),
    [project],
  );
}
