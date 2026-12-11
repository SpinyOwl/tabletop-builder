import { useMemo } from "react";
import { buildResourceTree, templateTraits, type Project } from "@ttb/core";
import type { RowLook, TemplateLook } from "./ResourceRow";

/** Sizes in the tree to a tenth of a millimetre: 21.65 → 21.7. */
const tenth = (mm: number) => Math.round(mm * 10) / 10;

/** What rows need from the project to pick icons, badges and sizes. */
function useRowLook(project: Project): RowLook {
  const templates = useMemo(
    () =>
      new Map(
        project.components.map((c): [string, TemplateLook] => [
          c.id,
          { traits: templateTraits(c), width: tenth(c.width), height: tenth(c.height) },
        ]),
      ),
    [project.components],
  );
  const deckTemplates = useMemo(
    () => new Map(project.decks.map((d) => [d.id, d.template])),
    [project.decks],
  );
  return useMemo(() => ({ templates, deckTemplates }), [templates, deckTemplates]);
}

/** The tree's rows and their look. */
export function useTreeView(project: Project) {
  const nodes = useMemo(() => buildResourceTree(project), [project]);
  const look = useRowLook(project);
  return { nodes, look };
}
