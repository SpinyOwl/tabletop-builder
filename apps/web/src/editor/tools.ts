import { Eraser, Hand, MousePointer2, Paintbrush, Tag, type LucideIcon } from "lucide-react";
import type { HotkeyId } from "../keymap/catalog";
import type { Tool } from "./editorStore";
import { NODE_ICONS } from "./nodeIcons";

export interface ToolDef {
  tool: Tool;
  icon: LucideIcon;
  hotkey: HotkeyId;
}

/** Tool bar groups: moving around the canvas, then drawing. */
export const TOOL_GROUPS: ToolDef[][] = [
  [
    { tool: "select", icon: MousePointer2, hotkey: "editor.tool.select" },
    { tool: "hand", icon: Hand, hotkey: "editor.tool.hand" },
  ],
  [
    { tool: "rect", icon: NODE_ICONS.rect, hotkey: "editor.tool.rect" },
    { tool: "ellipse", icon: NODE_ICONS.ellipse, hotkey: "editor.tool.ellipse" },
    { tool: "text", icon: NODE_ICONS.text, hotkey: "editor.tool.text" },
    { tool: "image", icon: NODE_ICONS.image, hotkey: "editor.tool.image" },
  ],
];

/** Map tools, shown while the component has a grid: paint terrain, remove cells, pick a cell to name. */
export const MAP_TOOLS: ToolDef[] = [
  { tool: "brush", icon: Paintbrush, hotkey: "editor.tool.brush" },
  { tool: "cellEraser", icon: Eraser, hotkey: "editor.tool.cellEraser" },
  { tool: "cellLabel", icon: Tag, hotkey: "editor.tool.cellLabel" },
];

export const TOOLS: ToolDef[] = [...TOOL_GROUPS.flat(), ...MAP_TOOLS];
