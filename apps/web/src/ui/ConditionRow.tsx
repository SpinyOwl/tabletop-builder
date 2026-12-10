import { X } from "lucide-react";
import type { Condition } from "@ttb/core";
import { useEditGroup } from "../editor/useEditGroup";
import { useI18n } from "../i18n/useI18n";
import { Icon } from "./Icon";

const CONDITION_OPS: readonly Condition["op"][] = [
  "eq",
  "ne",
  "gt",
  "gte",
  "lt",
  "lte",
  "contains",
  "empty",
  "notEmpty",
];

/** Operators that compare with nothing, so the row has no value box. */
const UNARY = new Set<Condition["op"]>(["empty", "notEmpty"]);

export interface ConditionField {
  name: string;
  numeric: boolean;
}

interface Props {
  condition: Condition;
  fields: readonly ConditionField[];
  onChange(next: Condition): void;
  onRemove(): void;
}

function typedValue(text: string, field: ConditionField | undefined): string | number {
  const n = Number(text.replace(",", "."));
  return field?.numeric && text.trim() !== "" && Number.isFinite(n) ? n : text;
}

/** One "field · operator · value" row of the condition builder. */
export function ConditionRow({ condition, fields, onChange, onRemove }: Props) {
  const { t } = useI18n();
  const group = useEditGroup();
  const field = fields.find((f) => f.name === condition.field);
  const set = (patch: Partial<Condition>) => onChange({ ...condition, ...patch });
  const setOp = (op: Condition["op"]) =>
    UNARY.has(op) ? onChange({ field: condition.field, op }) : set({ op });

  return (
    <div
      className={UNARY.has(condition.op) ? "cond-row unary" : "cond-row"}
      role="group"
      aria-label={t("cond.row")}
    >
      <select
        className="cond-field"
        aria-label={t("cond.field")}
        value={condition.field}
        onChange={(e) => set({ field: e.target.value })}
      >
        {!field && <option value={condition.field}>{condition.field}</option>}
        {fields.map((f) => (
          <option key={f.name} value={f.name}>
            {f.name}
          </option>
        ))}
      </select>
      <select
        className="cond-op"
        aria-label={t("cond.op")}
        value={condition.op}
        onChange={(e) => setOp(e.target.value as Condition["op"])}
      >
        {CONDITION_OPS.map((op) => (
          <option key={op} value={op}>
            {t(`cond.op.${op}`)}
          </option>
        ))}
      </select>
      {!UNARY.has(condition.op) && (
        <input
          className="cond-value"
          aria-label={t("cond.value")}
          value={condition.value ?? ""}
          {...group}
          onChange={(e) => set({ value: typedValue(e.target.value, field) })}
        />
      )}
      <button
        type="button"
        className="icon-btn cond-remove"
        title={t("cond.remove")}
        onClick={onRemove}
      >
        <Icon of={X} size={14} />
      </button>
    </div>
  );
}
