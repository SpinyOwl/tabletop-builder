import type { Project } from "@ttb/core";
import { getComponent, setNodeProp } from "../commands";
import type { Side } from "../editorStore";

/** Sets a dotted property path on the selected nodes. */
export type Setter = (path: string, value: unknown) => void;

/** The setter the inspector uses: each call is one edit of `ids` through `update`. */
export function nodeSetter(
  update: (recipe: (draft: Project) => void) => void,
  componentId: string,
  side: Side,
  ids: string[],
): Setter {
  return (path, value) =>
    update((d) => setNodeProp(getComponent(d, componentId)!, side, ids, path, value));
}
