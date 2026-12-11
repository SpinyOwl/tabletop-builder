import {
  Circle,
  Hand,
  Hexagon,
  PenTool,
  SplinePointer,
  Square,
  type LucideIcon,
} from "lucide-react";
import type { MessageKey } from "../../i18n/messages";
import type { HotkeyId } from "../../keymap/catalog";
import type { ShapeTool } from "./shapeStore";

interface ToolButton {
  tool: ShapeTool;
  icon: LucideIcon;
  label: MessageKey;
  /** A longer tooltip that explains how to use the tool. */
  hint?: MessageKey;
  hotkey: HotkeyId;
}

/** The Shape mode's tools with the shortcuts that pick them. */
export const SHAPE_TOOLS: ToolButton[] = [
  { tool: "points", icon: SplinePointer, label: "shape.tool.points", hotkey: "editor.tool.select" },
  {
    tool: "pen",
    icon: PenTool,
    label: "shape.tool.pen",
    hint: "shape.tool.penHint",
    hotkey: "shape.tool.pen",
  },
  { tool: "rect", icon: Square, label: "shape.tool.rect", hotkey: "editor.tool.rect" },
  { tool: "ellipse", icon: Circle, label: "shape.tool.ellipse", hotkey: "editor.tool.ellipse" },
  { tool: "polygon", icon: Hexagon, label: "shape.tool.polygon", hotkey: "shape.tool.polygon" },
  { tool: "hand", icon: Hand, label: "shape.tool.hand", hotkey: "editor.tool.hand" },
];
