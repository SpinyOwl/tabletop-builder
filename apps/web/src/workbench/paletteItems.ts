import type { TreeNode } from "@ttb/core";
import type { LucideIcon } from "lucide-react";

/** One choice in the Ctrl+K palette: a resource to open or a command to run. */
export interface PaletteItem {
  key: string;
  label: string;
  /** Resources are listed before commands, each under its own heading. */
  group: "resources" | "commands";
  icon: LucideIcon;
  /** Category of a resource, or the keyboard shortcut of a command, shown dimmed on the right. */
  hint?: string | undefined;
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
  const starts = (item: PaletteItem) => !!first && item.label.toLowerCase().startsWith(first);
  const ranked = [...matches.filter(starts), ...matches.filter((item) => !starts(item))];
  return [
    ...ranked.filter((item) => item.group === "resources"),
    ...ranked.filter((item) => item.group === "commands"),
  ];
}
