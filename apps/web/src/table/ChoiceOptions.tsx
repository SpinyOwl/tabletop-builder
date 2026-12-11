import { useState } from "react";
import { useI18n } from "../i18n/useI18n";

interface Props {
  options: readonly string[];
  onChange(options: string[]): void;
}

/** The values of a "choice" column, one per line; saved when the field loses focus. */
export function ChoiceOptions({ options, onChange }: Props) {
  const { t } = useI18n();
  const [text, setText] = useState(options.join("\n"));
  const save = () => onChange(text.split("\n"));
  return (
    <label className="tg-options">
      {t("table.options")}
      <textarea
        rows={Math.min(8, Math.max(3, options.length + 1))}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={save}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) save();
        }}
      />
    </label>
  );
}
