import { z } from "zod";
import { ColorSchema, IdSchema } from "./common";

/** A kind of map cell (meadow, forest…): its fill and optional icon, painted onto grid cells. */
export const TerrainSchema = z.object({
  id: IdSchema,
  name: z.string(),
  fill: ColorSchema,
  /** Icon code (see Project.icons) drawn in the middle of the cell. */
  icon: z.string().optional(),
});
export type Terrain = z.infer<typeof TerrainSchema>;
