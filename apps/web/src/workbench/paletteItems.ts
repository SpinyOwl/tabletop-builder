import type { TreeNode } from "@ttb/core";

/** One choice in the Ctrl+K palette: a resource to open or a command to run. */
export interface PaletteItem {
  key: string;
  label: string;
  /** Category or "command", shown dimmed on the right. */
  hint: string;
  run(): void;
}

/** Every resource row of the tree (not categories, folders or deck links). */
export function resourceRows(nodes: readonly TreeNode[]): TreeNode[] {
  return nodes.flatMap((node) => [
    ...(node.ref && !node.key.includes("/") ? [node] : []),
    ...resourceRows(node.children),
  ]);
}

/** Items whose label contains every word of the query, labels starting with it first. */
export function filterItems(items: readonly PaletteItem[], query: string): PaletteItem[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = items.filter((item) => {
    const label = item.label.toLowerCase();
    return words.every((w) => label.includes(w));
  });
  const first = words[0];
  if (!first) return matches;
  const starts = (item: PaletteItem) => item.label.toLowerCase().startsWith(first);
  return [...matches.filter(starts), ...matches.filter((item) => !starts(item))];
}
