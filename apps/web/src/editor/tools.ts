import { Eraser, Hand, MousePointer2, Paintbrush, Tag, type LucideIcon } from "lucide-react";
import type { MessageKey } from "../i18n/messages";
import type { HotkeyId } from "../keymap/catalog";
import type { Tool } from "./editorStore";
import { INSERTS, INTERACTION_INSERTS, type Insertable } from "./insertables";
import { NODE_ICONS } from "./nodeIcons";

export interface ToolDef {
  tool: Tool;
  icon: LucideIcon;
  hotkey: HotkeyId;
}

/** Moving around the canvas: always shown as they are. */
export const NAV_TOOLS: ToolDef[] = [
  { tool: "select", icon: MousePointer2, hotkey: "editor.tool.select" },
  { tool: "hand", icon: Hand, hotkey: "editor.tool.hand" },
];

const RECT: ToolDef = { tool: "rect", icon: NODE_ICONS.rect, hotkey: "editor.tool.rect" };
const ELLIPSE: ToolDef = {
  tool: "ellipse",
  icon: NODE_ICONS.ellipse,
  hotkey: "editor.tool.ellipse",
};
const TEXT: ToolDef = { tool: "text", icon: NODE_ICONS.text, hotkey: "editor.tool.text" };
const IMAGE: ToolDef = { tool: "image", icon: NODE_ICONS.image, hotkey: "editor.tool.image" };

/** Map tools, shown while the template has a grid: paint terrain, remove cells, pick a cell to name. */
export const MAP_TOOLS: ToolDef[] = [
  { tool: "brush", icon: Paintbrush, hotkey: "editor.tool.brush" },
  { tool: "cellEraser", icon: Eraser, hotkey: "editor.tool.cellEraser" },
  { tool: "cellLabel", icon: Tag, hotkey: "editor.tool.cellLabel" },
];

export const TOOLS: ToolDef[] = [...NAV_TOOLS, RECT, ELLIPSE, TEXT, IMAGE, ...MAP_TOOLS];

/** A tool bar group's item: a canvas tool, or a ready-made element to insert. */
export type BarItem = { tool: ToolDef } | { insert: Insertable };

/** Ways to add elements, grouped by what they make; one button per group, the rest in its list. */
export interface BarGroup {
  id: "shapes" | "text" | "media" | "layout" | "map" | "parts";
  label: MessageKey;
  items: BarItem[];
}

const tools = (...defs: ToolDef[]): BarItem[] => defs.map((tool) => ({ tool }));
const inserts = (...items: Insertable[]): BarItem[] => items.map((insert) => ({ insert }));

export const BAR_GROUPS: BarGroup[] = [
  {
    id: "shapes",
    label: "insert.group.shapes",
    items: [...tools(RECT, ELLIPSE), ...inserts(INSERTS.outline, INSERTS.gear)],
  },
  {
    id: "text",
    label: "insert.group.text",
    items: [...tools(TEXT), ...inserts(INSERTS.textOnArc)],
  },
  { id: "media", label: "insert.group.media", items: [...tools(IMAGE), ...inserts(INSERTS.html)] },
  {
    id: "layout",
    label: "insert.group.layout",
    items: inserts(
      INSERTS.grid,
      INSERTS.track,
      INSERTS.repeat,
      INSERTS.fold,
      INSERTS.cut,
      INSERTS.hole,
    ),
  },
  { id: "map", label: "insert.group.map", items: tools(...MAP_TOOLS) },
  { id: "parts", label: "parts.title", items: inserts(...INTERACTION_INSERTS) },
];
