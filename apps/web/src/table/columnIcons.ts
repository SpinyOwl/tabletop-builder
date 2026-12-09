import type { Column } from "@ttb/core";
import { Hash, Image, Link2, Palette, SquareCheck, Type, type LucideIcon } from "lucide-react";

/** Marker of a column's type in its header. */
export const COLUMN_TYPE_ICONS: Record<Column["type"], LucideIcon> = {
  text: Type,
  number: Hash,
  bool: SquareCheck,
  color: Palette,
  image: Image,
  rowRef: Link2,
};
