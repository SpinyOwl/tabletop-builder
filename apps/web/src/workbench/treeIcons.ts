import type { ResourceCategory, ResourceKind, TemplateFeature, TemplateShape } from "@ttb/core";
import {
  Braces,
  Circle,
  Code,
  CodeXml,
  FileCode,
  Folder,
  FoldVertical,
  Grid3x3,
  Hexagon,
  Images,
  Layers,
  Pentagon,
  Printer,
  RectangleHorizontal,
  RectangleVertical,
  RotateCw,
  Route,
  Shapes,
  SlidersHorizontal,
  Table2,
  Tag,
  type LucideIcon,
} from "lucide-react";

/** One icon per kind of resource; a category shows the icon of what it holds. */
export const RESOURCE_ICONS: Record<ResourceKind, LucideIcon> = {
  deck: Layers,
  component: RectangleVertical,
  markup: CodeXml,
  stylesheet: FileCode,
  table: Table2,
  variable: Braces,
  icon: Shapes,
  keyword: Tag,
  asset: Images,
  printProfile: Printer,
};

export const CATEGORY_ICONS: Record<ResourceCategory, LucideIcon> = {
  decks: RESOURCE_ICONS.deck,
  components: RESOURCE_ICONS.component,
  markups: RESOURCE_ICONS.markup,
  stylesheets: RESOURCE_ICONS.stylesheet,
  tables: RESOURCE_ICONS.table,
  variables: RESOURCE_ICONS.variable,
  icons: RESOURCE_ICONS.icon,
  keywords: RESOURCE_ICONS.keyword,
  assets: RESOURCE_ICONS.asset,
  printProfiles: RESOURCE_ICONS.printProfile,
};

export const FOLDER_ICON = Folder;

/** A template shows its outline: card upright or across, round, hex or a custom outline. */
export const SHAPE_ICONS: Record<TemplateShape, LucideIcon> = {
  portrait: RectangleVertical,
  landscape: RectangleHorizontal,
  round: Circle,
  hex: Hexagon,
  outline: Pentagon,
};

/** Small badges for what a template's content does. */
export const FEATURE_ICONS: Record<TemplateFeature, LucideIcon> = {
  html: Code,
  grid: Grid3x3,
  track: Route,
  dial: RotateCw,
  slider: SlidersHorizontal,
  fold: FoldVertical,
};
