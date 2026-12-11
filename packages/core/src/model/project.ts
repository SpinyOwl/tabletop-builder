import { z } from "zod";
import { ComponentSchema, type Component } from "./component";
import { IdSchema, LocaleSchema, FolderIdSchema } from "./common";
import { MarkupSchema, StylesheetSchema } from "./markup";
import { DeckSchema, IconSchema, KeywordSchema, TableSchema, VariableSchema } from "./data";
import { PrintProfileSchema } from "./print";
import { TerrainSchema } from "./terrain";

export const CURRENT_SCHEMA_VERSION = 7;

/** Fixed top-level groups of the project tree, in display order. */
export const RESOURCE_CATEGORIES = [
  "decks",
  "components",
  "markups",
  "stylesheets",
  "tables",
  "variables",
  "icons",
  "keywords",
  "assets",
  "printProfiles",
] as const;
export type ResourceCategory = (typeof RESOURCE_CATEGORIES)[number];

export const AssetSchema = z.object({
  /** User folder in the project tree; absent = category root. */
  folder: FolderIdSchema,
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

/** A user folder inside one category of the project tree. */
export const FolderSchema = z.object({
  id: IdSchema,
  category: z.enum(RESOURCE_CATEGORIES),
  name: z.string().min(1),
  /** Enclosing folder; absent = category root. */
  parent: IdSchema.optional(),
});
export type Folder = z.infer<typeof FolderSchema>;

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
  /** Map terrains painted onto grid cells. */
  terrains: z.array(TerrainSchema).default([]),
  assets: z.array(AssetSchema).default([]),
  fonts: z.array(FontSchema).default([]),
  printProfiles: z.array(PrintProfileSchema).default([]),
  /** HTML templates drawn by `html` nodes. */
  markups: z.array(MarkupSchema).default([]),
  /** Shared CSS files that markups link to by file name. */
  stylesheets: z.array(StylesheetSchema).default([]),
  folders: z.array(FolderSchema).default([]),
});
export type Project = Omit<z.infer<typeof ProjectSchema>, "components"> & {
  components: Component[];
};
