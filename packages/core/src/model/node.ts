import { z } from "zod";
import { BindingsSchema, type Bindings } from "./binding";
import { ColorSchema, IdSchema, MmSchema, type Id } from "./common";
import type { CellLabelFormat } from "../grid/labels";
import { RichTextSchema, type RichText } from "./richtext";
import { ShapeSchema, type Shape } from "./shape";

export const TransformSchema = z.object({
  x: MmSchema.default(0),
  y: MmSchema.default(0),
  rotate: z.number().default(0),
  scaleX: z.number().default(1),
  scaleY: z.number().default(1),
});
export type Transform = z.infer<typeof TransformSchema>;

export const StyleSchema = z.object({
  fill: ColorSchema.optional(),
  stroke: ColorSchema.optional(),
  strokeWidth: MmSchema.nonnegative().optional(),
  opacity: z.number().min(0).max(1).optional(),
  /** Corner radius for rects. */
  radius: MmSchema.nonnegative().optional(),
});
export type Style = z.infer<typeof StyleSchema>;

/** Effects are the only things rasterised in vector PDF export (per node, at target DPI). */
export const EffectSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("shadow"),
    dx: MmSchema,
    dy: MmSchema,
    blur: MmSchema.nonnegative(),
    color: ColorSchema.default("rgba(0,0,0,0.5)"),
  }),
  z.object({
    type: z.literal("glow"),
    blur: MmSchema.nonnegative(),
    color: ColorSchema,
  }),
  z.object({ type: z.literal("blur"), radius: MmSchema.nonnegative() }),
]);
export type Effect = z.infer<typeof EffectSchema>;

/** Which outputs include the node. */
export const ExportFlagsSchema = z.object({
  print: z.boolean().default(true),
  digital: z.boolean().default(true),
  /** Guides and hints: shown in the editor only unless explicitly exported. */
  guide: z.boolean().default(false),
  /** Kept in the "low ink" print variant. */
  lowInk: z.boolean().default(true),
});
export type ExportFlags = z.infer<typeof ExportFlagsSchema>;

export const TextBoxSchema = z.object({
  w: MmSchema.positive(),
  h: MmSchema.positive(),
  /** none: clip/overflow; shrink: auto-fit down; grow: box grows. */
  fit: z.enum(["none", "shrink", "grow"]).default("none"),
});

export const TextStyleSchema = z.object({
  font: z.string().default("Noto Sans"),
  /** Font size in mm (cap-independent em size). */
  size: MmSchema.positive().default(3.5),
  weight: z.number().int().min(100).max(900).default(400),
  fill: ColorSchema.default("#1b1b1f"),
  align: z.enum(["start", "center", "end", "justify"]).default("start"),
  valign: z.enum(["top", "middle", "bottom"]).default("top"),
  lineHeight: z.number().positive().default(1.2),
  letterSpacing: z.number().default(0),
});
export type TextStyle = z.infer<typeof TextStyleSchema>;

interface NodeBase {
  id: Id;
  name?: string | undefined;
  transform: Transform;
  visible: boolean;
  locked: boolean;
  /** Id of a sibling node used as a mask. */
  mask?: Id | undefined;
  /** alpha: show only inside the mask; subtract: cut the mask out (windows). */
  maskMode: "alpha" | "subtract";
  effects: Effect[];
  export: ExportFlags;
  bind: Bindings;
}

export interface GroupNode extends NodeBase {
  type: "group";
  children: Node[];
}
export interface RectNode extends NodeBase {
  type: "rect";
  w: number;
  h: number;
  style: Style;
}
export interface EllipseNode extends NodeBase {
  type: "ellipse";
  w: number;
  h: number;
  style: Style;
}
export interface PathNode extends NodeBase {
  type: "path";
  d: string;
  style: Style;
  /** Follows the template outline grown by `offset` mm (negative: inside); `d` is kept in sync. */
  outline?: { offset: number } | undefined;
}
export interface TextNode extends NodeBase {
  type: "text";
  box: z.infer<typeof TextBoxSchema>;
  content: RichText;
  textStyle: TextStyle;
  /** Id of a path node to lay the text along. */
  onPath?: Id | undefined;
}
export interface ImageNode extends NodeBase {
  type: "image";
  w: number;
  h: number;
  /** Asset id (SHA-256). */
  asset?: Id | undefined;
  fit: "cover" | "contain" | "fill";
}
export interface GearNode extends NodeBase {
  type: "gear";
  teeth: number;
  outerR: number;
  innerR: number;
  style: Style;
}
/** What a grid cell holds beyond the grid's own look; keyed "col,row" in `GridNode.cells`. */
export const GridCellSchema = z.object({
  /** Terrain id (see Project.terrains). */
  terrain: IdSchema.optional(),
  /** The cell is cut out of the map (irregular map edges). */
  off: z.boolean().optional(),
  /** Name printed in the cell ("Castle"). */
  label: z.string().optional(),
});
export type GridCell = z.infer<typeof GridCellSchema>;

export interface GridNode extends NodeBase {
  type: "grid";
  kind: "square" | "hex";
  cols: number;
  rows: number;
  /** Square side, or the distance between a hex's opposite flat sides. */
  cell: number;
  /** Hexes only: pointy = vertices up and down, rows offset; flat = columns offset. */
  orientation: "pointy" | "flat";
  /** Which rows (pointy) or columns (flat) are pushed half a cell along. */
  offset: "odd" | "even";
  /** Hexes only: the whole cols × rows block, or the largest hexagon inside it. */
  shape: "rect" | "hexagon";
  labels: CellLabelFormat;
  cells: Record<string, GridCell>;
  /** Table whose "Cell", "Terrain" and "Label" columns hold the map; it wins over `cells`. */
  cellsTable?: Id | undefined;
  style: Style;
}
/** A run of numbered spaces (score track, race track) laid along a path. */
export interface TrackNode extends NodeBase {
  type: "track";
  w: number;
  h: number;
  /** edge: around the box; snake: rows back and forth; custom: along `d`. */
  path: "edge" | "snake" | "custom";
  /** Custom path in the node's own mm (SVG path data). */
  d: string;
  /** Spaces on a snake or custom path; an edge track fits as many as its size allows. */
  count: number;
  shape: "square" | "circle" | "hex";
  /** Space size across, mm. */
  size: number;
  /** Number printed on the first space, and the step between spaces. */
  start: number;
  step: number;
  /** Every Nth space is drawn in `highlight`; 0 = none. */
  highlightEvery: number;
  /** Numbers turn with the path instead of staying upright. */
  rotateLabels: boolean;
  /** Own text per space instead of its number; empty entries keep the number. */
  labels: string[];
  fill: string;
  highlight: string;
  style: Style;
}
export interface RepeatNode extends NodeBase {
  type: "repeat";
  /** Fixed count; a binding on "count" overrides it per card. */
  count: number;
  /** ring: copies around a full circle, each turned to face outwards (dial numbers). */
  layout: "row" | "column" | "arc" | "ring";
  spacing: number;
  /** Ring radius in mm, centre to copy centre; absent = twice the copy size. */
  radius?: number | undefined;
  /** Comma-separated values, one per copy, read as {{$item}}; sets the count when given. */
  items?: string | undefined;
  child: Node;
}
/** A block drawn from HTML/CSS markup (a Markup resource) by the HTML engine. */
export interface HtmlNode extends NodeBase {
  type: "html";
  w: number;
  h: number;
  /** Markup resource id; absent = empty block. */
  markup?: Id | undefined;
  /** CSS custom properties set on the block root: "--accent" → "{{Color}}". */
  vars: Record<string, string>;
}
export interface DielineNode extends NodeBase {
  type: "dieline";
  d: string;
  kind: "cut" | "fold";
}
/** A hole cut through the piece it sits on (its layer, or its moving part): the cut line follows it. */
export interface HoleNode extends NodeBase {
  type: "hole";
  w: number;
  h: number;
  /** Corner radius of a rectangular hole. */
  radius: number;
  shape: Shape;
}

export type Node =
  | GroupNode
  | RectNode
  | EllipseNode
  | PathNode
  | TextNode
  | ImageNode
  | GearNode
  | GridNode
  | TrackNode
  | RepeatNode
  | HtmlNode
  | DielineNode
  | HoleNode;
export type NodeType = Node["type"];

const base = {
  id: IdSchema,
  name: z.string().optional(),
  transform: TransformSchema.default({ x: 0, y: 0, rotate: 0, scaleX: 1, scaleY: 1 }),
  visible: z.boolean().default(true),
  locked: z.boolean().default(false),
  mask: IdSchema.optional(),
  maskMode: z.enum(["alpha", "subtract"]).default("alpha"),
  effects: z.array(EffectSchema).default([]),
  export: ExportFlagsSchema.default({ print: true, digital: true, guide: false, lowInk: true }),
  bind: BindingsSchema.default({}),
};
const style = StyleSchema.default({});

export const NodeSchema: z.ZodType<Node> = z.lazy(() =>
  z.discriminatedUnion("type", [
    z.object({ ...base, type: z.literal("group"), children: z.array(NodeSchema).default([]) }),
    z.object({ ...base, type: z.literal("rect"), w: MmSchema, h: MmSchema, style }),
    z.object({ ...base, type: z.literal("ellipse"), w: MmSchema, h: MmSchema, style }),
    z.object({
      ...base,
      type: z.literal("path"),
      d: z.string(),
      style,
      outline: z.object({ offset: z.number() }).optional(),
    }),
    z.object({
      ...base,
      type: z.literal("text"),
      box: TextBoxSchema,
      content: RichTextSchema.default([]),
      textStyle: TextStyleSchema.default(TextStyleSchema.parse({})),
      onPath: IdSchema.optional(),
    }),
    z.object({
      ...base,
      type: z.literal("image"),
      w: MmSchema,
      h: MmSchema,
      asset: IdSchema.optional(),
      fit: z.enum(["cover", "contain", "fill"]).default("cover"),
    }),
    z.object({
      ...base,
      type: z.literal("gear"),
      teeth: z.number().int().min(3),
      outerR: MmSchema.positive(),
      innerR: MmSchema.positive(),
      style,
    }),
    z.object({
      ...base,
      type: z.literal("grid"),
      kind: z.enum(["square", "hex"]),
      cols: z.number().int().positive(),
      rows: z.number().int().positive(),
      cell: MmSchema.positive(),
      orientation: z.enum(["pointy", "flat"]).default("pointy"),
      offset: z.enum(["odd", "even"]).default("odd"),
      shape: z.enum(["rect", "hexagon"]).default("rect"),
      labels: z.enum(["none", "colrow", "a1", "axial"]).default("none"),
      cells: z.record(z.string().regex(/^\d+,\d+$/), GridCellSchema).default({}),
      cellsTable: IdSchema.optional(),
      style,
    }),
    z.object({
      ...base,
      type: z.literal("track"),
      w: MmSchema.positive(),
      h: MmSchema.positive(),
      path: z.enum(["edge", "snake", "custom"]).default("edge"),
      d: z.string().default(""),
      count: z.number().int().positive().default(30),
      shape: z.enum(["square", "circle", "hex"]).default("square"),
      size: MmSchema.positive().default(20),
      start: z.number().default(0),
      step: z.number().default(1),
      highlightEvery: z.number().int().nonnegative().default(5),
      rotateLabels: z.boolean().default(true),
      labels: z.array(z.string()).default([]),
      fill: ColorSchema.default("#fffdf8"),
      highlight: ColorSchema.default("#c9a227"),
      style,
    }),
    z.object({
      ...base,
      type: z.literal("repeat"),
      count: z.number().int().nonnegative().default(1),
      layout: z.enum(["row", "column", "arc", "ring"]).default("row"),
      spacing: MmSchema.default(1),
      radius: MmSchema.positive().optional(),
      items: z.string().optional(),
      child: NodeSchema,
    }),
    z.object({
      ...base,
      type: z.literal("html"),
      w: MmSchema.positive(),
      h: MmSchema.positive(),
      markup: IdSchema.optional(),
      vars: z.record(z.string().regex(/^--[\w-]+$/), z.string()).default({}),
    }),
    z.object({
      ...base,
      type: z.literal("dieline"),
      d: z.string(),
      kind: z.enum(["cut", "fold"]),
    }),
    z.object({
      ...base,
      type: z.literal("hole"),
      w: MmSchema.positive(),
      h: MmSchema.positive(),
      radius: MmSchema.nonnegative().default(0),
      shape: ShapeSchema.default({ kind: "rect" }),
    }),
  ]),
) as unknown as z.ZodType<Node>;

/** Partial edits applied to one node of one card (Deck.overrides). */
export const NodePatchSchema = z.record(z.string(), z.unknown());
export type NodePatch = z.infer<typeof NodePatchSchema>;
