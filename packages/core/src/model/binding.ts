import { z } from "zod";

/**
 * Where a node property gets its value from when rendered against data.
 * - template: text with {{name}} placeholders, e.g. "{{name}}" or "{{$index}}/{{$total}}"
 * - lookup:   a lookup table row picked by key, e.g. factions[{{faction}}].frame
 * - expr:     the "advanced" safe expression, e.g. "cost > 0"
 * - when:     the condition builder's output (saved in the same shape as expr)
 */
export const ConditionSchema = z.object({
  field: z.string(),
  op: z.enum(["eq", "ne", "gt", "gte", "lt", "lte", "empty", "notEmpty", "contains"]),
  value: z.union([z.string(), z.number()]).optional(),
});
export type Condition = z.infer<typeof ConditionSchema>;

export const BindingSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("template"), template: z.string() }),
  z.object({
    kind: z.literal("lookup"),
    table: z.string(),
    key: z.string(),
    column: z.string(),
  }),
  z.object({ kind: z.literal("expr"), expr: z.string() }),
  z.object({
    kind: z.literal("when"),
    combine: z.enum(["and", "or"]).default("and"),
    conditions: z.array(ConditionSchema),
  }),
]);
export type Binding = z.infer<typeof BindingSchema>;

/** Node property path → binding, e.g. { "text": …, "style.fill": …, "visible": … }. */
export const BindingsSchema = z.record(z.string(), BindingSchema);
export type Bindings = z.infer<typeof BindingsSchema>;
