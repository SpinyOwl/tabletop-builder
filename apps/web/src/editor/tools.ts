import { Hand, MousePointer2, type LucideIcon } from "lucide-react";
import type { Tool } from "./editorStore";
import { NODE_ICONS } from "./nodeIcons";

export interface ToolDef {
  tool: Tool;
  icon: LucideIcon;
  key: string;
}

/** Tool bar groups: moving around the canvas, then drawing. */
export const TOOL_GROUPS: ToolDef[][] = [
  [
    { tool: "select", icon: MousePointer2, key: "v" },
    { tool: "hand", icon: Hand, key: "h" },
  ],
  [
    { tool: "rect", icon: NODE_ICONS.rect, key: "r" },
    { tool: "ellipse", icon: NODE_ICONS.ellipse, key: "e" },
    { tool: "text", icon: NODE_ICONS.text, key: "t" },
    { tool: "image", icon: NODE_ICONS.image, key: "i" },
  ],
];

export const TOOLS: ToolDef[] = TOOL_GROUPS.flat();
