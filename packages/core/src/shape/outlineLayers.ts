import { createNode } from "../model/factory";
import type { Node, PathNode } from "../model/node";
import type { Template } from "../model/template";
import { walk } from "../model/tree";
import { outlinePath } from "../outline";

/** Default distance of a new outline layer inside the cut line, in mm. */
export const OUTLINE_LAYER_INSET = 1.5;

/** A path layer that follows the template outline, `offset` mm out (negative: inside). */
export function createOutlineLayer(name: string, offset = -OUTLINE_LAYER_INSET): PathNode {
  return createNode({
    type: "path",
    name,
    d: "",
    outline: { offset },
    style: { stroke: "#34588c", strokeWidth: 0.5 },
  });
}

/**
 * Re-derives the path of every outline layer from the template's outline, so
 * the layer follows shape, size and corner changes. Leaves unchanged paths
 * alone (no patch for an edit that did not move the outline).
 */
export function syncOutlineLayers(template: Template): void {
  const sync = (n: Node) => {
    if (n.type !== "path" || !n.outline) return;
    const d = outlinePath(template, n.outline.offset);
    if (n.d !== d) n.d = d;
  };
  walk(template.face, sync);
  if (template.back) walk(template.back, sync);
}
