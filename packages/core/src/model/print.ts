import { z } from "zod";
import { IdSchema, LocaleSchema, MmSchema, SizeSchema, FolderIdSchema } from "./common";

/** How a component larger than the printable area is split over several sheets. */
export const TilingSchema = z.object({
  /** overlap: each tile keeps a glue strip under its neighbour; butt: tiles meet edge to edge. */
  join: z.enum(["overlap", "butt"]).default("overlap"),
  /** Width of the glue strip, mm (overlap join only). */
  overlap: MmSchema.nonnegative().default(10),
  /** Registration marks and tile labels in the margins. */
  marks: z.boolean().default(true),
  /** An assembly page with the tile map before the tiles. */
  assembly: z.boolean().default(true),
  /** Turn the paper when that needs fewer sheets. */
  rotate: z.boolean().default(false),
  /** For print shops: no tiles, one page the size of the component with its bleed. */
  fullPage: z.boolean().default(false),
});
export type Tiling = z.infer<typeof TilingSchema>;

export const DEFAULT_TILING: Tiling = TilingSchema.parse({});

export const PrintProfileSchema = z.object({
  /** User folder in the project tree; absent = category root. */
  folder: FolderIdSchema,
  id: IdSchema,
  name: z.string(),
  paper: SizeSchema.default({ width: 210, height: 297 }),
  orientation: z.enum(["portrait", "landscape"]).default("portrait"),
  margin: MmSchema.nonnegative().default(5),
  gap: MmSchema.nonnegative().default(0),
  bleed: MmSchema.nonnegative().default(3),
  cropMarks: z.boolean().default(true),
  tiling: TilingSchema.default(DEFAULT_TILING),
  /** tight: circles and hexes nest in offset lines; grid: every shape in a card-like grid. */
  packing: z.enum(["tight", "grid"]).default("tight"),
  foldMarks: z.boolean().default(false),
  duplex: z
    .object({
      enabled: z.boolean().default(false),
      flip: z.enum(["long", "short"]).default("long"),
      /** Measured back shift from the calibration sheet. */
      offsetX: MmSchema.default(0),
      offsetY: MmSchema.default(0),
    })
    .default({ enabled: false, flip: "long", offsetX: 0, offsetY: 0 }),
  variant: z.enum(["full", "lowInk", "bw"]).default("full"),
  colorMode: z.enum(["rgb", "cmyk"]).default("rgb"),
  dpi: z.number().int().positive().default(300),
  /** Languages to export: "default", "all", or a list; one file set per language. */
  locales: z.union([z.enum(["default", "all"]), z.array(LocaleSchema).min(1)]).default("default"),
  /** PNG file names, e.g. "{{id}}_{{$locale}}_{{$n:03}}". */
  fileNamePattern: z.string().default("{{$index:02}}"),
  /** Cut lines: `files` = .cut.svg + .cut.dxf per sheet next to the PDF; `pdfPage` = a cut page after each sheet. */
  cut: z
    .object({ files: z.boolean().default(false), pdfPage: z.boolean().default(false) })
    .default({ files: false, pdfPage: false }),
});
export type PrintProfile = z.infer<typeof PrintProfileSchema>;
