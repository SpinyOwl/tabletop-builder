import type { ComponentType, ResourceCategory, ResourceKind } from "@ttb/core";
import {
  Braces,
  CircleDot,
  CodeXml,
  FileCode,
  Folder,
  Images,
  Layers,
  LayoutGrid,
  NotebookText,
  Package,
  PersonStanding,
  Printer,
  RectangleVertical,
  Route,
  Shapes,
  SquareCode,
  SquareUser,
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

/** A deck whose template is a token: a token set. */
export const TOKEN_SET_ICON = CircleDot;

/** A component shows what it is: card, character, board, token and so on. */
export const COMPONENT_TYPE_ICONS: Record<ComponentType, LucideIcon> = {
  card: RectangleVertical,
  htmlCard: SquareCode,
  character: SquareUser,
  board: LayoutGrid,
  track: Route,
  token: TOKEN_SET_ICON,
  standee: PersonStanding,
  sheet: NotebookText,
  box: Package,
};
