import { z } from "zod";
import { IdSchema, MmSchema, PointSchema, FolderIdSchema } from "./common";
import { NodeSchema, type GroupNode, type Node } from "./node";

/**
 * Where a new component starts: its default size, corner and name. Not
 * stored — once made, a component is what its shape, size and content say.
 */
export type ComponentKind = "card" | "character" | "board" | "token" | "sheet" | "box";

/** Outline the component is cut along; the trim box is width × height. */
export const ShapeSchema = z.discriminatedUnion("kind", [
  /** Rectangle with the component's corner radius. */
  z.object({ kind: z.literal("rect") }),
  /** Circle or ellipse inscribed in the trim box. */
  z.object({ kind: z.literal("ellipse") }),
  /** Hexagon inscribed in the trim box; pointy = vertices at top and bottom. */
  z.object({ kind: z.literal("hex"), orientation: z.enum(["pointy", "flat"]).default("pointy") }),
  /** Custom outline in trim coordinates (origin at the trim corner). */
  z.object({ kind: z.literal("path"), d: z.string().min(1) }),
]);
export type Shape = z.infer<typeof ShapeSchema>;

/**
 * A part is a node group printed on its own (dials, sliders). Its nodes sit
 * in the face tree; their order there puts the part under or over the base.
 */
export const PartSchema = z.object({
  id: IdSchema,
  name: z.string(),
  nodes: z.array(IdSchema),
  /** Cut outline: "auto" follows the part's shapes, else the id of one of its nodes. */
  outline: z.union([z.literal("auto"), IdSchema]).default("auto"),
  /** Printed on the parts sheet; off = drawn with the base (e.g. a printed-on marker). */
  separate: z.boolean().default(true),
});
export type Part = z.infer<typeof PartSchema>;

/** What holds a dial on its pivot; `hole` overrides the kind's usual hole diameter. */
export const FastenerSchema = z.object({
  kind: z.enum(["brad", "grommet", "none"]).default("brad"),
  hole: MmSchema.positive().optional(),
});
export type Fastener = z.infer<typeof FastenerSchema>;

/** Start position in steps: a number, or a template such as "{{Health}}". */
const StartSchema = z.union([z.number(), z.string()]).optional();

export const JointSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("rotate"),
    id: IdSchema,
    part: IdSchema,
    pivot: PointSchema,
    /** Degrees; omit both for a free dial. */
    min: z.number().optional(),
    max: z.number().optional(),
    /** Detent count over the full range (12 → snaps every 30°). */
    steps: z.number().int().positive().optional(),
    start: StartSchema,
    fastener: FastenerSchema.default({ kind: "brad" }),
  }),
  z.object({
    type: z.literal("slide"),
    id: IdSchema,
    part: IdSchema,
    from: PointSchema,
    to: PointSchema,
    steps: z.number().int().positive().optional(),
    start: StartSchema,
  }),
]);
export type Joint = z.infer<typeof JointSchema>;
export type RotateJoint = Extract<Joint, { type: "rotate" }>;
export type SlideJoint = Extract<Joint, { type: "slide" }>;

const SideSchema = NodeSchema as z.ZodType<Node>;

export const ComponentSchema = z.object({
  /** User folder in the project tree; absent = category root. */
  folder: FolderIdSchema,
  id: IdSchema,
  name: z.string(),
  width: MmSchema.positive(),
  height: MmSchema.positive(),
  radius: MmSchema.nonnegative().default(0),
  shape: ShapeSchema.default({ kind: "rect" }),
  bleed: MmSchema.nonnegative().default(3),
  safe: MmSchema.nonnegative().default(3),
  face: SideSchema,
  back: SideSchema.optional(),
  /** Another component drawn as this one's back (a shared card back); wins over `back`. */
  sharedBack: IdSchema.optional(),
  /** Variant of another component: stores only differences (node patches by id). */
  extends: IdSchema.optional(),
  patches: z.record(IdSchema, z.record(z.string(), z.unknown())).default({}),
  parts: z.array(PartSchema).default([]),
  joints: z.array(JointSchema).default([]),
});
export type Component = Omit<z.infer<typeof ComponentSchema>, "face" | "back"> & {
  face: GroupNode;
  back?: GroupNode | undefined;
};
