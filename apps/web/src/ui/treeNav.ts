/** Anything shown in a tree: a key, and children that may be empty. */
export interface TreeLike<T> {
  key: string;
  children: readonly T[];
}

export interface VisibleRow<T> {
  node: T;
  level: number;
  parent?: string | undefined;
}

/** Rows a person can see: children of expanded nodes only, in display order. */
export function visibleRows<T extends TreeLike<T>>(
  nodes: readonly T[],
  expanded: ReadonlySet<string>,
  level = 1,
  parent?: string,
): VisibleRow<T>[] {
  return nodes.flatMap((node) => [
    { node, level, parent },
    ...(expanded.has(node.key) ? visibleRows(node.children, expanded, level + 1, node.key) : []),
  ]);
}

export type TreeMove =
  | { kind: "focus"; key: string }
  | { kind: "expand"; key: string }
  | { kind: "collapse"; key: string };

/** What an arrow, Home or End key does on the focused row, per the ARIA tree pattern. */
export function treeKeyMove<T extends TreeLike<T>>(
  rows: VisibleRow<T>[],
  focused: string,
  key: string,
  expanded: ReadonlySet<string>,
): TreeMove | undefined {
  const i = rows.findIndex((r) => r.node.key === focused);
  const row = rows[i];
  if (!row) return undefined;
  const focusAt = (j: number) => {
    const target = rows[j];
    return target ? ({ kind: "focus", key: target.node.key } as const) : undefined;
  };
  const isOpen = expanded.has(focused);
  const hasChildren = row.node.children.length > 0;
  switch (key) {
    case "ArrowDown":
      return focusAt(i + 1);
    case "ArrowUp":
      return focusAt(i - 1);
    case "Home":
      return focusAt(0);
    case "End":
      return focusAt(rows.length - 1);
    case "ArrowRight":
      if (!hasChildren) return undefined;
      return isOpen ? focusAt(i + 1) : { kind: "expand", key: focused };
    case "ArrowLeft":
      if (isOpen) return { kind: "collapse", key: focused };
      return row.parent ? { kind: "focus", key: row.parent } : undefined;
  }
  return undefined;
}
