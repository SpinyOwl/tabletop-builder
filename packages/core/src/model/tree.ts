import type { GroupNode, Node } from "./node";

/** Direct children of a node: group children or a repeater's template child. */
export function childrenOf(node: Node): Node[] {
  if (node.type === "group") return node.children;
  if (node.type === "repeat") return [node.child];
  return [];
}

/** Depth-first walk; return false from the visitor to skip a subtree. */
export function walk(node: Node, visit: (n: Node, parent: Node | null) => unknown): void {
  const go = (n: Node, parent: Node | null) => {
    if (visit(n, parent) === false) return;
    for (const c of childrenOf(n)) go(c, n);
  };
  go(node, null);
}

export function findNode(root: Node, id: string): Node | undefined {
  let found: Node | undefined;
  walk(root, (n) => {
    if (found) return false;
    if (n.id === id) found = n;
  });
  return found;
}

/** Group that directly contains the node, with its index. */
export function findParent(
  root: Node,
  id: string,
): { parent: GroupNode; index: number } | undefined {
  let result: { parent: GroupNode; index: number } | undefined;
  walk(root, (n) => {
    if (result) return false;
    if (n.type === "group") {
      const index = n.children.findIndex((c) => c.id === id);
      if (index >= 0) result = { parent: n, index };
    }
  });
  return result;
}

/** Removes a node from its group (mutates; use inside an immer recipe). */
export function removeNode(root: Node, id: string): Node | undefined {
  const at = findParent(root, id);
  if (!at) return undefined;
  return at.parent.children.splice(at.index, 1)[0];
}

/** Moves a node within its group: +1 forward (up in the layer list), -1 back. */
export function reorderNode(root: Node, id: string, delta: number): boolean {
  const at = findParent(root, id);
  if (!at) return false;
  const to = Math.max(0, Math.min(at.parent.children.length - 1, at.index + delta));
  if (to === at.index) return false;
  const [n] = at.parent.children.splice(at.index, 1);
  at.parent.children.splice(to, 0, n!);
  return true;
}

/** All ids in a subtree, used to give copies fresh ids. */
export function collectIds(node: Node): string[] {
  const ids: string[] = [];
  walk(node, (n) => void ids.push(n.id));
  return ids;
}

/** Deep copy of a subtree with new ids from `makeId`; mask references inside are remapped. */
export function cloneWithNewIds(node: Node, makeId: () => string): Node {
  const map = new Map<string, string>();
  for (const id of collectIds(node)) map.set(id, makeId());
  const copy = JSON.parse(JSON.stringify(node)) as Node;
  walk(copy, (n) => {
    n.id = map.get(n.id) ?? n.id;
    if (n.mask && map.has(n.mask)) n.mask = map.get(n.mask);
    if (n.type === "text" && n.onPath && map.has(n.onPath)) n.onPath = map.get(n.onPath);
  });
  return copy;
}

/** "Slot 01" → base "Slot", sep " ", digits "01"; undefined without a trailing number. */
function splitTrailingNumber(name: string) {
  let end = name.length;
  while (end > 0 && /\d/.test(name[end - 1]!)) end--;
  if (end === name.length) return undefined;
  let start = end;
  while (start > 0 && /\s/.test(name[start - 1]!)) start--;
  return { base: name.slice(0, start), sep: name.slice(start, end), digits: name.slice(end) };
}

/**
 * Next name in a numbered series: "Slot 1" → "Slot 2", "Hex" → "Hex 2".
 * Skips names already taken.
 */
export function nextNumberedName(name: string, taken: ReadonlySet<string>): string {
  const m = splitTrailingNumber(name);
  const base = m ? m.base : name;
  const sep = m?.sep || " ";
  let n = m ? Number(m.digits) + 1 : 2;
  const width = m ? m.digits.length : 1;
  let candidate: string;
  do {
    candidate = `${base}${sep}${String(n).padStart(width, "0")}`;
    n++;
  } while (taken.has(candidate));
  return candidate;
}
