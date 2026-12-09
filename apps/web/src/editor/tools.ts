import { Hand, MousePointer2, type LucideIcon } from "lucide-react";
import type { Tool } from "./editorStore";
import { NODE_ICONS } from "./nodeIcons";

export const TOOLS: { tool: Tool; icon: LucideIcon; key: string }[] = [
  { tool: "select", icon: MousePointer2, key: "v" },
  { tool: "rect", icon: NODE_ICONS.rect, key: "r" },
  { tool: "ellipse", icon: NODE_ICONS.ellipse, key: "e" },
  { tool: "text", icon: NODE_ICONS.text, key: "t" },
  { tool: "image", icon: NODE_ICONS.image, key: "i" },
  { tool: "hand", icon: Hand, key: "h" },
];
