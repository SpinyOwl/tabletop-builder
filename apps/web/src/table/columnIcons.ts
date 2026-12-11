import type { ColumnType } from "@ttb/core";
import {
  Hash,
  Image,
  Link2,
  ListChecks,
  Palette,
  SquareCheck,
  Type,
  type LucideIcon,
} from "lucide-react";

/** Marker of a column's type in its header, in menu order. */
export const COLUMN_TYPE_ICONS: Record<ColumnType, LucideIcon> = {
  text: Type,
  number: Hash,
  bool: SquareCheck,
  color: Palette,
  image: Image,
  rowRef: Link2,
  choice: ListChecks,
};

export const COLUMN_TYPES = Object.keys(COLUMN_TYPE_ICONS) as ColumnType[];
