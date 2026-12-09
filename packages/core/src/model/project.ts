import { z } from "zod";
import { ComponentSchema, type Component } from "./component";
import { IdSchema, LocaleSchema } from "./common";
import { DeckSchema, IconSchema, KeywordSchema, TableSchema, VariableSchema } from "./data";
import { PrintProfileSchema } from "./print";

export const CURRENT_SCHEMA_VERSION = 1;

export const AssetSchema = z.object({
  /** SHA-256 of the bytes, hex. */
  id: IdSchema,
  name: z.string(),
  mime: z.string(),
  size: z.number().int().nonnegative(),
  kind: z.enum(["image", "font"]),
  /** Pixel size for images, for DPI warnings. */
  px: z.object({ width: z.number(), height: z.number() }).optional(),
});
export type Asset = z.infer<typeof AssetSchema>;

export const FontSchema = z.object({
  family: z.string(),
  /** Uploaded file, or absent for Google/system fonts. */
  asset: IdSchema.optional(),
  source: z.enum(["builtin", "google", "upload", "system"]).default("builtin"),
  weight: z.number().int().default(400),
  style: z.enum(["normal", "italic"]).default("normal"),
});
export type Font = z.infer<typeof FontSchema>;

export const ProjectSchema = z.object({
  schemaVersion: z.literal(CURRENT_SCHEMA_VERSION),
  id: IdSchema,
  name: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
  /** Content languages (BCP 47 codes); the first-class text is in defaultLocale. */
  locales: z.array(LocaleSchema).min(1).default(["en"]),
  /** Language used when a translation is missing. */
  defaultLocale: LocaleSchema.default("en"),
  /** Translation table: key column + one translatable text column, used as {{t:key}}. */
  translationTable: IdSchema.optional(),
  /** Font family per language, used when a text's font lacks that script. */
  fallbackFonts: z.record(LocaleSchema, z.string()).default({}),
  components: z.array(ComponentSchema).default([]),
  decks: z.array(DeckSchema).default([]),
  tables: z.array(TableSchema).default([]),
  /** Project variables, used as {{name}} or {{project.name}}. */
  variables: z.record(z.string(), VariableSchema).default({}),
  icons: z.array(IconSchema).default([]),
  keywords: z.array(KeywordSchema).default([]),
  assets: z.array(AssetSchema).default([]),
  fonts: z.array(FontSchema).default([]),
  printProfiles: z.array(PrintProfileSchema).default([]),
});
export type Project = Omit<z.infer<typeof ProjectSchema>, "components"> & {
  components: Component[];
};
