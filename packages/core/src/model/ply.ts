import { z } from "zod";
import { IdSchema, MmSchema } from "./common";
import { NodeSchema, type GroupNode, type Node } from "./node";
import { ShapeSchema } from "./shape";

/** What a layer is cut from; it sets the default thickness and groups print runs. */
export const PlyMaterialSchema = z.enum(["paper", "board", "foam", "film"]);
export type PlyMaterial = z.infer<typeof PlyMaterialSchema>;

/** Usual thickness of each material in mm, used for a new layer and the 3D view. */
export const MATERIAL_THICKNESS: Record<PlyMaterial, number> = {
  paper: 0.3,
  board: 1.5,
  foam: 3,
  film: 0.2,
};

/** Which sides of a layer are printed; `none` is an unprinted spacer, cut only. */
export const PlyPrintSchema = z.enum(["face", "both", "none"]);
export type PlyPrint = z.infer<typeof PlyPrintSchema>;

/**
 * A physical layer of a template: one sheet of material in the card's stack.
 * Its elements are the children of one top-level group of the face tree;
 * the order of those groups is the order of the stack, bottom first.
 */
export const PlySchema = z.object({
  id: IdSchema,
  name: z.string(),
  /** The top-level face group that holds this layer's elements. */
  node: IdSchema,
  /** Own cut outline; absent = the template's shape. */
  shape: ShapeSchema.optional(),
  material: PlyMaterialSchema.default("paper"),
  thickness: MmSchema.positive().default(MATERIAL_THICKNESS.paper),
  print: PlyPrintSchema.default("face"),
  /** Own reverse side; the bottom layer's reverse is the template's back instead. */
  reverse: (NodeSchema as z.ZodType<Node>).optional(),
});
export type Ply = Omit<z.infer<typeof PlySchema>, "reverse"> & { reverse?: GroupNode | undefined };
