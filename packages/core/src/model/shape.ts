import { z } from "zod";
import { MmSchema, PointSchema } from "./common";

/**
 * How a point joins its two sides: a corner may bend, a smooth point keeps
 * its handles in line, a symmetric one also keeps them the same length.
 */
export const ShapePointTypeSchema = z.enum(["corner", "smooth", "symmetric"]);
export type ShapePointType = z.infer<typeof ShapePointTypeSchema>;

/** A point of an editable outline, in trim coordinates; handles are absolute. */
export const ShapePointSchema = z.object({
  x: MmSchema,
  y: MmSchema,
  /** Handle of the curve that arrives here; absent = straight. */
  in: PointSchema.optional(),
  /** Handle of the curve that leaves here; absent = straight. */
  out: PointSchema.optional(),
  type: ShapePointTypeSchema.default("corner"),
  /** Rounds a corner with this radius in mm. */
  radius: MmSchema.nonnegative().default(0),
});
export type ShapePoint = z.infer<typeof ShapePointSchema>;

/**
 * One closed outline. With a mirror it holds only the drawn part: a chain
 * that starts and ends on the mirror axes, repeated across them.
 */
export const ContourSchema = z.object({ points: z.array(ShapePointSchema).min(2) });
export type Contour = z.infer<typeof ContourSchema>;

/** Mirror axes through the trim box centre: x = left↔right, y = top↕bottom. */
export const MirrorSchema = z.enum(["none", "x", "y", "xy"]);
export type Mirror = z.infer<typeof MirrorSchema>;

/** A custom outline made of editable contours, cut along their union. */
export const CustomShapeSchema = z.object({
  kind: z.literal("custom"),
  contours: z.array(ContourSchema).min(1),
  mirror: MirrorSchema.default("none"),
});
export type CustomShape = z.infer<typeof CustomShapeSchema>;

/** Outline the template is cut along; the trim box is width × height. */
export const ShapeSchema = z.discriminatedUnion("kind", [
  /** Rectangle with the template's corner radius. */
  z.object({ kind: z.literal("rect") }),
  /** Circle or ellipse inscribed in the trim box. */
  z.object({ kind: z.literal("ellipse") }),
  /** Hexagon inscribed in the trim box; pointy = vertices at top and bottom. */
  z.object({ kind: z.literal("hex"), orientation: z.enum(["pointy", "flat"]).default("pointy") }),
  /** Custom outline of editable contours in trim coordinates (origin at the trim corner). */
  CustomShapeSchema,
]);
export type Shape = z.infer<typeof ShapeSchema>;
