import { walk, type Template, type Node } from "@ttb/core";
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
 * Faces the templates' text may need: each text node's family and weight,
 * plus bold and italic, since runs and bound values may switch to them.
 */
export function fontQueries(templates: readonly Template[]): FontQuery[] {
  const found = new Map<string, FontQuery>();
  for (const template of templates) {
    for (const side of [template.face, template.back]) {
      if (!side) continue;
      walk(side, (node) => {
        for (const q of nodeQueries(node)) found.set(queryKey(q), q);
      });
    }
  }
  return [...found.values()];
}
