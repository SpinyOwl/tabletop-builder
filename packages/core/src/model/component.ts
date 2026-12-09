import { z } from "zod";
import { IdSchema, MmSchema, PointSchema, FolderIdSchema } from "./common";
import { NodeSchema, type GroupNode, type Node } from "./node";

export const ComponentKindSchema = z.enum(["card", "character", "board", "token", "sheet", "box"]);
export type ComponentKind = z.infer<typeof ComponentKindSchema>;

/** A part is a node group printed on its own (dials, sliders). */
export const PartSchema = z.object({
  id: IdSchema,
  name: z.string(),
  nodes: z.array(IdSchema),
});
export type Part = z.infer<typeof PartSchema>;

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
  }),
  z.object({
    type: z.literal("slide"),
    id: IdSchema,
    part: IdSchema,
    from: PointSchema,
    to: PointSchema,
    steps: z.number().int().positive().optional(),
  }),
]);
export type Joint = z.infer<typeof JointSchema>;

const SideSchema = NodeSchema as z.ZodType<Node>;

export const ComponentSchema = z.object({
  /** User folder in the project tree; absent = category root. */
  folder: FolderIdSchema,
  id: IdSchema,
  name: z.string(),
  kind: ComponentKindSchema,
  width: MmSchema.positive(),
  height: MmSchema.positive(),
  radius: MmSchema.nonnegative().default(0),
  bleed: MmSchema.nonnegative().default(3),
  safe: MmSchema.nonnegative().default(3),
  face: SideSchema,
  back: SideSchema.optional(),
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
