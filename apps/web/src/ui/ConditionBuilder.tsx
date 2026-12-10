import { Plus } from "lucide-react";
import { compileExpr, conditionsExpr, ExprError, type Binding, type Condition } from "@ttb/core";
import { useEditGroup } from "../editor/useEditGroup";
import { useI18n } from "../i18n/useI18n";
import { ConditionRow, type ConditionField } from "./ConditionRow";
import { Icon } from "./Icon";

type Filter = Extract<Binding, { kind: "when" | "expr" }>;

interface Props {
  /** Undefined = no condition, everything passes. */
  value: Filter | undefined;
  fields: readonly ConditionField[];
  onChange(next: Filter | undefined): void;
}

function exprProblem(expr: string): string | undefined {
  if (expr.trim() === "") return undefined;
  try {
    compileExpr(expr);
    return undefined;
  } catch (error) {
    if (error instanceof ExprError) return error.message;
    throw error;
  }
}

/** A free expression with its parse error under it. */
export function ExpressionEditor({
  expr,
  onChange,
}: {
  expr: string;
  onChange(expr: string): void;
}) {
  const { t } = useI18n();
  const group = useEditGroup();
  const problem = exprProblem(expr);
  return (
    <>
      <textarea
        aria-label={t("cond.expr")}
        className="cond-expr"
        rows={3}
        spellCheck={false}
        value={expr}
        {...group}
        onChange={(e) => onChange(e.target.value)}
      />
      {problem && <p className="dialog-error">{problem}</p>}
    </>
  );
}

/**
 * "Field · operator · value" rows joined with AND/OR, or a free expression.
 * Switching to the expression keeps the rows' meaning; switching back starts over.
 */
export function ConditionBuilder({ value, fields, onChange }: Props) {
  const { t } = useI18n();
  const conditions = value?.kind === "when" ? value.conditions : [];
  const combine = value?.kind === "when" ? value.combine : "and";
  const setRows = (rows: Condition[], join = combine) =>
    onChange(rows.length ? { kind: "when", combine: join, conditions: rows } : undefined);
  const addRow = () => setRows([...conditions, { field: fields[0]?.name ?? "", op: "eq" }]);
  const toExpr = () => onChange({ kind: "expr", expr: conditionsExpr(conditions, combine) });

  return (
    <div className="cond">
      <div className="seg" role="group" aria-label={t("cond.mode")}>
        <button type="button" aria-pressed={value?.kind !== "expr"} onClick={() => setRows([])}>
          {t("cond.mode.rows")}
        </button>
        <button type="button" aria-pressed={value?.kind === "expr"} onClick={toExpr}>
          {t("cond.mode.expr")}
        </button>
      </div>
      {value?.kind === "expr" ? (
        <ExpressionEditor expr={value.expr} onChange={(expr) => onChange({ kind: "expr", expr })} />
      ) : (
        <>
          {conditions.length > 1 && (
            <div className="seg" role="group" aria-label={t("cond.combine")}>
              {(["and", "or"] as const).map((join) => (
                <button
                  key={join}
                  type="button"
                  aria-pressed={combine === join}
                  onClick={() => setRows(conditions, join)}
                >
                  {t(`cond.${join}`)}
                </button>
              ))}
            </div>
          )}
          {conditions.map((condition, i) => (
            <ConditionRow
              key={i}
              condition={condition}
              fields={fields}
              onChange={(next) => setRows(conditions.map((c, j) => (j === i ? next : c)))}
              onRemove={() => setRows(conditions.filter((_, j) => j !== i))}
            />
          ))}
          <button type="button" className="btn small" onClick={addRow}>
            <Icon of={Plus} size={14} />
            {t("cond.add")}
          </button>
        </>
      )}
    </div>
  );
}
