import type { Binding, Node } from "@ttb/core";

const PLACEHOLDER = /\{\{\s*([^}]+?)\s*\}\}/;

function fieldOf(b: Binding): string | null {
  switch (b.kind) {
    case "template":
      return PLACEHOLDER.exec(b.template)?.[1] ?? null;
    case "lookup":
      return b.table;
    case "when":
      return b.conditions[0]?.field ?? null;
    case "expr":
      return null;
  }
}

/**
 * Short name of the data a node reads, shown as a chip in the layers list:
 * the first field it is bound to, "" when bound only by an expression,
 * null when the node reads no data.
 */
export function bindingLabel(n: Node): string | null {
  if (n.type === "text") {
    const run = n.content.find((r) => r.t === "field");
    if (run && run.t === "field") return run.name;
  }
  const bindings = Object.values(n.bind);
  if (!bindings.length) return null;
  for (const b of bindings) {
    const field = fieldOf(b);
    if (field) return field;
  }
  return "";
}
