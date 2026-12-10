import type { Binding } from "@ttb/core";
import { useI18n } from "../../i18n/useI18n";
import { ExpressionEditor } from "../../ui/ConditionBuilder";
import { useEditGroup } from "../useEditGroup";
import { columnOf, type BindingKind } from "./bindingKind";
import type { DataSources } from "./useDataFields";

interface Props {
  kind: BindingKind;
  binding: Binding;
  sources: DataSources;
  onChange(next: Binding): void;
}

type Lookup = Extract<Binding, { kind: "lookup" }>;

function LookupFields({ binding, sources, onChange }: Props & { binding: Lookup }) {
  const { t } = useI18n();
  const group = useEditGroup();
  const table = sources.lookups.find((x) => x.id === binding.table);
  return (
    <>
      <select
        aria-label={t("data.lookupTable")}
        value={binding.table}
        onChange={(e) => onChange({ ...binding, table: e.target.value })}
      >
        {!table && <option value={binding.table}>—</option>}
        {sources.lookups.map((x) => (
          <option key={x.id} value={x.id}>
            {x.name}
          </option>
        ))}
      </select>
      <input
        aria-label={t("data.lookupKey")}
        value={binding.key}
        {...group}
        onChange={(e) => onChange({ ...binding, key: e.target.value })}
      />
      <select
        aria-label={t("data.lookupColumn")}
        value={binding.column}
        onChange={(e) => onChange({ ...binding, column: e.target.value })}
      >
        {table?.columns.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>
    </>
  );
}

/** The editor of one binding by its kind: column picker, template, lookup or expression. */
export function BindingFields({ kind, binding, sources, onChange }: Props) {
  const { t } = useI18n();
  const group = useEditGroup();
  if (kind === "column") {
    const column = columnOf(binding) ?? "";
    return (
      <select
        aria-label={t("data.column")}
        value={column}
        onChange={(e) => onChange({ kind: "template", template: `{{${e.target.value}}}` })}
      >
        {!sources.fields.some((f) => f.name === column) && <option value={column}>{column}</option>}
        {sources.fields.map((f) => (
          <option key={f.name} value={f.name}>
            {f.name}
          </option>
        ))}
      </select>
    );
  }
  if (binding.kind === "template") {
    return (
      <input
        aria-label={t("data.template")}
        value={binding.template}
        {...group}
        onChange={(e) => onChange({ kind: "template", template: e.target.value })}
      />
    );
  }
  if (binding.kind === "lookup") {
    return <LookupFields kind={kind} binding={binding} sources={sources} onChange={onChange} />;
  }
  if (binding.kind === "expr") {
    return (
      <ExpressionEditor expr={binding.expr} onChange={(expr) => onChange({ kind: "expr", expr })} />
    );
  }
  return null;
}
