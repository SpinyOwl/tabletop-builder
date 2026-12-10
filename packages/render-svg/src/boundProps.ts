import type { Node } from "@ttb/core";
import type { RenderContext } from "./context";
import { boundString } from "./state";

/** Bound properties the renderers read themselves. */
const SELF_READ = new Set(["text", "visible", "count"]);

/** Text from data as the type the property already has (numbers stay numbers). */
function typed(current: unknown, value: string): unknown {
  if (typeof current !== "number") return value;
  const n = Number(value.replace(",", "."));
  return Number.isFinite(n) ? n : current;
}

function setPath(target: Record<string, unknown>, keys: string[], value: string): void {
  const last = keys.pop()!;
  let at = target;
  for (const key of keys) {
    const next = at[key];
    at[key] = next !== null && typeof next === "object" ? { ...next } : {};
    at = at[key] as Record<string, unknown>;
  }
  at[last] = typed(at[last], value);
}

/**
 * The node with data-bound properties (e.g. "style.fill", "asset", "x") set
 * for the current card. Shallow copies only the objects on each bound path.
 */
export function withBoundProps(node: Node, ctx: RenderContext): Node {
  const props = Object.keys(node.bind).filter((p) => !SELF_READ.has(p));
  if (props.length === 0) return node;
  const out = { ...node } as unknown as Record<string, unknown>;
  for (const prop of props) {
    const value = boundString(node, prop, ctx);
    if (value === undefined || value === "") continue;
    setPath(out, prop.split("."), value);
  }
  return out as unknown as Node;
}
