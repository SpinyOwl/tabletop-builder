import { useState } from "react";
import { Info } from "lucide-react";
import type { Column } from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { Icon } from "../ui/Icon";

interface Props {
  /** Text columns that show one value in every language. */
  columns: readonly Column[];
  code: string;
  fallback: string;
  onTranslate(columns: readonly Column[]): void;
}

/** "In EN the column X is the same for every language" with a fix, under the tool bar. */
export function LanguageHint({ columns, code, fallback, onTranslate }: Props) {
  const { t } = useI18n();
  const [hidden, setHidden] = useState<string | null>(null);
  const key = `${code}:${columns.map((c) => c.id).join()}`;
  if (columns.length === 0 || hidden === key) return null;
  const one = columns.length === 1;
  const names = columns.map((c) => (one ? c.name : `«${c.name}»`)).join(", ");
  const vars = { code: code.toUpperCase(), fallback: fallback.toUpperCase(), names };
  return (
    <div className="tg-hint" role="status">
      <Icon of={Info} size={14} />
      <span>{t(one ? "table.hintOne" : "table.hintMany", vars)}</span>
      <button type="button" className="btn small" onClick={() => onTranslate(columns)}>
        {t(one ? "table.makeTranslatable" : "table.makeTranslatableMany")}
      </button>
      <span className="grow" />
      <button type="button" className="btn small" onClick={() => setHidden(key)}>
        {t("table.hideHint")}
      </button>
    </div>
  );
}
