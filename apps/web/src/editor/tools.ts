import type { Tool } from "./editorStore";

export const TOOLS: { tool: Tool; icon: string; key: string }[] = [
  { tool: "select", icon: "↖", key: "v" },
  { tool: "rect", icon: "▭", key: "r" },
  { tool: "ellipse", icon: "◯", key: "e" },
  { tool: "text", icon: "T", key: "t" },
  { tool: "image", icon: "▣", key: "i" },
  { tool: "hand", icon: "✋", key: "h" },
];
