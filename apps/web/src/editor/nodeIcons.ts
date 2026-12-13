import type { Node } from "@ttb/core";
import {
  Circle,
  CircleDashed,
  CodeXml,
  Cog,
  Group,
  Hexagon,
  Image,
  PenTool,
  Repeat2,
  Route,
  Scissors,
  Square,
  Type,
  type LucideIcon,
} from "lucide-react";

/** The icon that stands for a node type in layers, menus and the tool bar. */
export const NODE_ICONS: Record<Node["type"], LucideIcon> = {
  group: Group,
  rect: Square,
  ellipse: Circle,
  path: PenTool,
  text: Type,
  image: Image,
  gear: Cog,
  grid: Hexagon,
  track: Route,
  repeat: Repeat2,
  html: CodeXml,
  dieline: Scissors,
  hole: CircleDashed,
};
