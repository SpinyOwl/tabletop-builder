import type { TreeNode } from "@ttb/core";
import type { LucideIcon } from "lucide-react";

/** Headings of the palette, in the order their items are listed. */
const GROUPS = ["cards", "resources", "commands"] as const;

/** One choice in the Ctrl+K palette: a resource to open, a command to run or a list to pick from. */
export type PaletteItem = PaletteEntry & ({ run(): void } | { next: PaletteStep });

interface PaletteEntry {
  key: string;
  label: string;
  /** Items are listed by group, each group under its own heading. */
  group: (typeof GROUPS)[number];
  icon: LucideIcon;
  /** Category of a resource, or the keyboard shortcut of a command, shown dimmed on the right. */
  hint?: string | undefined;
}

/** A second list the palette switches to when its item is chosen, such as the cards to open. */
export interface PaletteStep {
  placeholder: string;
  items(): PaletteItem[];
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
  return GROUPS.flatMap((group) => ranked.filter((item) => item.group === group));
}
