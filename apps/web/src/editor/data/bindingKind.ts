import { fieldRef, type Binding } from "@ttb/core";
import type { DataSources } from "./useDataFields";

/** How the inspector offers a binding; "column" is a template of one {{field}}. */
export type BindingKind = "none" | "column" | "template" | "lookup" | "expr";
export const BINDING_KINDS: readonly BindingKind[] = [
  "none",
  "column",
  "template",
  "lookup",
  "expr",
];

const ONE_FIELD = /^\{\{\s*([^{}]+?)\s*\}\}$/;

/** The column a "column" binding reads, if the binding is one. */
export function columnOf(binding: Binding | undefined): string | undefined {
  return binding?.kind === "template" ? ONE_FIELD.exec(binding.template)?.[1] : undefined;
}

export function kindOf(binding: Binding | undefined): BindingKind {
  if (!binding) return "none";
  if (columnOf(binding) !== undefined) return "column";
  if (binding.kind === "when") return "expr";
  return binding.kind;
}

type Maker = (current: Binding | undefined, field: string, sources: DataSources) => Binding;

function lookupBinding(field: string, sources: DataSources): Binding {
  const table = sources.lookups[0];
  const column = table?.columns.find((c) => c.id !== table.key) ?? table?.columns[0];
  return { kind: "lookup", table: table?.id ?? "", key: `{{${field}}}`, column: column?.id ?? "" };
}

const MAKERS: Record<Exclude<BindingKind, "none">, Maker> = {
  column: (_, field) => ({ kind: "template", template: `{{${field}}}` }),
  template: (current, field) => ({
    kind: "template",
    template: current?.kind === "template" ? current.template : `{{${field}}}`,
  }),
  lookup: (_, field, sources) => lookupBinding(field, sources),
  expr: (current, field) => ({
    kind: "expr",
    expr: current?.kind === "expr" ? current.expr : fieldRef(field),
  }),
};

/** A starting binding of a kind, keeping what the current one reads where it can. */
export function bindingOfKind(
  kind: BindingKind,
  current: Binding | undefined,
  sources: DataSources,
): Binding | undefined {
  if (kind === "none") return undefined;
  const field = columnOf(current) ?? sources.fields[0]?.name ?? "";
  return MAKERS[kind](current, field, sources);
}
