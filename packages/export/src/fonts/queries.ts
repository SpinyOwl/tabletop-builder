import { walk, type Component, type Node } from "@ttb/core";
import type { FontQuery } from "./library";

const BOLD = 700;

function nodeQueries(node: Node): FontQuery[] {
  if (!("textStyle" in node)) return [];
  const { font: family, weight } = node.textStyle;
  const bold = Math.max(BOLD, weight);
  return [false, true].flatMap((italic) => [
    { family, weight, italic },
    { family, weight: bold, italic },
  ]);
}

const queryKey = (q: FontQuery) => `${q.family.toLowerCase()}|${q.weight}|${q.italic}`;

/**
 * Faces the components' text may need: each text node's family and weight,
 * plus bold and italic, since runs and bound values may switch to them.
 */
export function fontQueries(components: readonly Component[]): FontQuery[] {
  const found = new Map<string, FontQuery>();
  for (const component of components) {
    for (const side of [component.face, component.back]) {
      if (!side) continue;
      walk(side, (node) => {
        for (const q of nodeQueries(node)) found.set(queryKey(q), q);
      });
    }
  }
  return [...found.values()];
}
