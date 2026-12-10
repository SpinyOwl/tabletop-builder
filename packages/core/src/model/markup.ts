import { z } from "zod";
import { FolderIdSchema, IdSchema } from "./common";

/** An HTML template with {{…}} bindings, drawn by `html` nodes. */
export const MarkupSchema = z.object({
  /** User folder in the project tree; absent = category root. */
  folder: FolderIdSchema,
  id: IdSchema,
  name: z.string(),
  html: z.string().default(""),
});
export type Markup = z.infer<typeof MarkupSchema>;

/** A shared CSS file; markups link it as `<link rel="stylesheet" href="styles/<name>.css">`. */
export const StylesheetSchema = z.object({
  folder: FolderIdSchema,
  id: IdSchema,
  name: z.string(),
  css: z.string().default(""),
});
export type Stylesheet = z.infer<typeof StylesheetSchema>;
