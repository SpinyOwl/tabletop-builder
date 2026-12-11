import { useRef, useState } from "react";
import { Check } from "lucide-react";
import type { Column } from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { Icon } from "../ui/Icon";
import { useDismiss } from "../ui/useDismiss";
import { COLUMN_TYPES } from "./columnIcons";

export interface ColumnActions {
  rename(name: string): void;
  setType(type: Column["type"]): void;
  setTranslatable(on: boolean): void;
  remove(): void;
}

interface Props {
  column: Column;
  anchor: DOMRect;
  actions: ColumnActions;
  /** Only renaming: the column's type, languages and presence are fixed (translations table). */
  fixed?: boolean;
  /** Asks for a new column next to this one. */
  onInsert(side: "left" | "right"): void;
  onClose(): void;
}

function RenameField({ column, onDone }: { column: Column; onDone(name?: string): void }) {
  const { t } = useI18n();
  const [name, setName] = useState(column.name);
  return (
    <input
      className="tg-rename"
      aria-label={t("table.columnName")}
      autoFocus
      value={name}
      onChange={(e) => setName(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === "Enter") onDone(name.trim() || undefined);
        if (e.key === "Escape") onDone();
      }}
    />
  );
}

/** Menu of a column header: rename, insert, type, per-language values, delete (only rename when fixed). */
export function ColumnMenu({ column, anchor, actions, fixed = false, onInsert, onClose }: Props) {
  const { t } = useI18n();
  const root = useRef<HTMLDivElement>(null);
  const [renaming, setRenaming] = useState(false);
  useDismiss(root, true, onClose);
  const run = (action: () => void) => () => {
    action();
    onClose();
  };
  const item = (label: string, action: () => void, checked?: boolean, danger = false) => (
    <button
      key={label}
      type="button"
      role={checked === undefined ? "menuitem" : "menuitemcheckbox"}
      aria-checked={checked}
      className={danger ? "menu-item danger" : "menu-item"}
      onClick={run(action)}
    >
      <span className="tg-check">{checked && <Icon of={Check} size={14} />}</span>
      {label}
    </button>
  );

  return (
    <div
      ref={root}
      className="menu tg-menu"
      role="menu"
      aria-label={column.name}
      style={{ left: anchor.left, top: anchor.bottom + 4 }}
    >
      {renaming ? (
        <RenameField
          column={column}
          onDone={(name) => {
            if (name) actions.rename(name);
            onClose();
          }}
        />
      ) : (
        <button
          type="button"
          role="menuitem"
          className="menu-item"
          onClick={() => setRenaming(true)}
        >
          <span className="tg-check" />
          {t("tree.rename")}
        </button>
      )}
      {!fixed && (
        <>
          {item(t("table.insertLeft"), () => onInsert("left"))}
          {item(t("table.insertRight"), () => onInsert("right"))}
          <div className="menu-sep" role="separator" />
          {COLUMN_TYPES.map((type) =>
            item(t(`table.type.${type}`), () => actions.setType(type), column.type === type),
          )}
          <div className="menu-sep" role="separator" />
          {item(
            t("table.translatable"),
            () => actions.setTranslatable(!column.translatable),
            column.translatable,
          )}
          {item(t("table.deleteColumn"), actions.remove, undefined, true)}
        </>
      )}
    </div>
  );
}
