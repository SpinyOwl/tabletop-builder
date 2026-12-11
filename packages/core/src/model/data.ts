import { z } from "zod";
import { BindingSchema } from "./binding";
import { ColorSchema, IdSchema, LocalizedSchema, LocaleSchema, FolderIdSchema } from "./common";
import { NodePatchSchema } from "./node";
import { RunStyleSchema } from "./richtext";

export const ColumnTypeSchema = z.enum([
  "text",
  "number",
  "image",
  "color",
  "rowRef",
  "bool",
  "choice",
]);
export type ColumnType = z.infer<typeof ColumnTypeSchema>;

export const ColumnSchema = z.object({
  id: IdSchema,
  name: z.string(),
  type: ColumnTypeSchema.default("text"),
  /** Cells hold one value per language: { "en": "Fireball", "ru": "Огненный шар" }. */
  translatable: z.boolean().default(false),
  /** Values a "choice" column offers, in menu order. */
  options: z.array(z.string()).optional(),
});
export type Column = z.infer<typeof ColumnSchema>;

export const RowSchema = z.object({
  id: IdSchema,
  /** Column id → value; per-language object in translatable columns. */
  cells: z.record(z.string(), LocalizedSchema),
});
export type Row = z.infer<typeof RowSchema>;

export const TableSourceSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("local") }),
  z.object({ kind: z.literal("csv"), fileName: z.string(), importedAt: z.string() }),
  z.object({ kind: z.literal("xlsx"), fileName: z.string(), importedAt: z.string() }),
  /** Published Google Sheet CSV link; read-only here, "Refresh" pulls it again. */
  z.object({
    kind: z.literal("gsheet"),
    url: z.url(),
    refreshedAt: z.string().optional(),
  }),
]);
export type TableSource = z.infer<typeof TableSourceSchema>;

export const TableSchema = z.object({
  /** User folder in the project tree; absent = category root. */
  folder: FolderIdSchema,
  id: IdSchema,
  name: z.string(),
  columns: z.array(ColumnSchema),
  rows: z.array(RowSchema),
  /**
   * Lookup and translation tables: the column whose value is the key
   * ("fire" → image, colour; "ui.attack" → one column per locale).
   */
  key: IdSchema.optional(),
  source: TableSourceSchema.default({ kind: "local" }),
  /** Deleted rows, restorable. */
  trash: z.array(RowSchema).default([]),
});
export type Table = z.infer<typeof TableSchema>;

export const DeckSchema = z.object({
  /** User folder in the project tree; absent = category root. */
  folder: FolderIdSchema,
  id: IdSchema,
  name: z.string(),
  /** The template every card is drawn with, unless a row picks a variant. */
  template: IdSchema,
  table: IdSchema,
  /** Column that picks a template variant per row (template name or id). */
  templateColumn: IdSchema.optional(),
  /** Column with the number of copies; 1 if absent. */
  countColumn: IdSchema.optional(),
  filter: BindingSchema.optional(),
  /** Per-card edits: row id → node id → patch, applied over the template. */
  overrides: z.record(IdSchema, z.record(IdSchema, NodePatchSchema)).default({}),
});
export type Deck = z.infer<typeof DeckSchema>;

export const VariableSchema = z.object({
  /** User folder in the project tree; absent = category root. */
  folder: FolderIdSchema,
  type: z.enum(["text", "number", "color", "image"]).default("text"),
  value: LocalizedSchema,
});
export type Variable = z.infer<typeof VariableSchema>;

export const IconSchema = z.object({
  /** User folder in the project tree; absent = category root. */
  folder: FolderIdSchema,
  code: z.string().regex(/^[a-z0-9_+-]+$/i),
  asset: IdSchema,
  /** Optional tint for single-colour icons. */
  color: ColorSchema.optional(),
});
export type Icon = z.infer<typeof IconSchema>;

export const KeywordSchema = z.object({
  /** User folder in the project tree; absent = category root. */
  folder: FolderIdSchema,
  /** Name in the default language; {{keyword:Name}} and the fallback for other languages. */
  name: z.string().min(1),
  /** Name in other languages: {{keyword:X}} finds the keyword by any of them. */
  names: z.record(LocaleSchema, z.string()).default({}),
  style: RunStyleSchema.default({ bold: true }),
  /** Rules reminder shown as a tooltip and optionally printed. */
  reminder: LocalizedSchema.optional(),
});
export type Keyword = z.infer<typeof KeywordSchema>;
