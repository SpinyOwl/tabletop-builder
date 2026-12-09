import { z } from "zod";

export const IdSchema = z.string().min(1);
export type Id = z.infer<typeof IdSchema>;

/** Optional link from a resource to its folder in the project tree. */
export const FolderIdSchema = IdSchema.optional();

/** Millimetres. Every length in the document uses this unit. */
export const MmSchema = z.number().finite();

/** CSS colour string: #rgb, #rrggbb, #rrggbbaa, rgb(), hsl() or a name. */
export const ColorSchema = z.string().min(1);

/** A scalar value, as found in table cells and variables. */
export const ScalarSchema = z.union([z.string(), z.number(), z.boolean(), z.null()]);
export type Scalar = z.infer<typeof ScalarSchema>;

/** Language code: "en", "ru", "pt-BR". */
export const LocaleSchema = z.string().regex(/^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/);
export type Locale = z.infer<typeof LocaleSchema>;

/** A value that may differ per locale: "Ashes" or { ru: "Пепел", en: "Ashes" }. */
export const LocalizedSchema = z.union([ScalarSchema, z.record(z.string(), ScalarSchema)]);
export type Localized = z.infer<typeof LocalizedSchema>;

export const PointSchema = z.object({ x: MmSchema, y: MmSchema });
export type Point = z.infer<typeof PointSchema>;

export const SizeSchema = z.object({ width: MmSchema.positive(), height: MmSchema.positive() });
export type Size = z.infer<typeof SizeSchema>;
