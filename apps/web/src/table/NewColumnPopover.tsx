import { useRef, useState, type FormEvent } from "react";
import type { ColumnType } from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { Icon } from "../ui/Icon";
import { useDismiss } from "../ui/useDismiss";
import { COLUMN_TYPE_ICONS, COLUMN_TYPES } from "./columnIcons";

/** What the person chose for a new column. */
export interface NewColumn {
  name: string;
  type: ColumnType;
  translatable: boolean;
}

interface Props {
  anchor: DOMRect;
  /** More than one project language: text columns can be translatable. */
  multilingual: boolean;
  onAdd(column: NewColumn): void;
  onClose(): void;
}

/** Name, type and languages of a column before it is added. */
export function NewColumnPopover({ anchor, multilingual, onAdd, onClose }: Props) {
  const { t } = useI18n();
  const root = useRef<HTMLFormElement>(null);
  const [name, setName] = useState("");
  const [type, setType] = useState<ColumnType>("text");
  const [translatable, setTranslatable] = useState(multilingual);
  useDismiss(root, true, onClose);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const named = name.trim() || t("table.newColumn");
    onAdd({ name: named, type, translatable: type === "text" && translatable });
    onClose();
  };

  return (
    <form
      ref={root}
      className="tg-new-column"
      role="dialog"
      aria-label={t("table.newColumnTitle")}
      style={{ left: anchor.left, top: anchor.bottom + 4 }}
      onSubmit={submit}
    >
      <label>
        {t("table.columnName")}
        <input
          autoFocus
          value={name}
          placeholder={t("table.newColumn")}
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      <fieldset className="tg-new-types">
        <legend>{t("table.columnType")}</legend>
        {COLUMN_TYPES.map((option) => (
          <label key={option} className={option === type ? "on" : undefined}>
            <input
              type="radio"
              name="column-type"
              checked={option === type}
              onChange={() => setType(option)}
            />
            <Icon of={COLUMN_TYPE_ICONS[option]} size={14} />
            {t(`table.type.${option}`)}
          </label>
        ))}
      </fieldset>
      {multilingual && type === "text" && (
        <label className="tg-new-check">
          <input
            type="checkbox"
            checked={translatable}
            onChange={(e) => setTranslatable(e.target.checked)}
          />
          {t("table.translatable")}
        </label>
      )}
      <button type="submit" className="btn small primary">
        {t("table.add")}
      </button>
    </form>
  );
}
