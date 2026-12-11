import { useRef, useState } from "react";
import { Check, Filter } from "lucide-react";
import type { Column } from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { Icon } from "../ui/Icon";
import { useDismiss } from "../ui/useDismiss";
import { ChoiceOptions } from "./ChoiceOptions";
import { COLUMN_TYPES } from "./columnIcons";

export interface ColumnActions {
  rename(name: string): void;
  setType(type: Column["type"]): void;
  setTranslatable(on: boolean): void;
  /** The values a "choice" column offers. */
  setOptions(options: string[]): void;
  remove(): void;
}

/** The column's place in the tab's sort and filter. */
export interface ColumnView {
  /** True = descending, false = ascending, null = not sorted by this column. */
  descending: boolean | null;
  filter: string;
  sort(descending: boolean | null): void;
  setFilter(text: string): void;
  /** Only for the first column: whether it stays in place while scrolling sideways. */
  frozen?: boolean | undefined;
  setFrozen?(on: boolean): void;
}

interface Props {
  column: Column;
  view: ColumnView;
  anchor: DOMRect;
  actions: ColumnActions;
  /** Only renaming: the column's type, languages and presence are fixed (translations table). */
  fixed?: boolean;
  /** Only sort and filter: the table follows a Google Sheet. */
  viewOnly?: boolean;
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

function FilterField({ view }: { view: ColumnView }) {
  const { t } = useI18n();
  return (
    <label className="tg-filter">
      <Icon of={Filter} size={14} />
      <input
        type="search"
        aria-label={t("table.filter")}
        placeholder={t("table.filter")}
        value={view.filter}
        onChange={(e) => view.setFilter(e.target.value)}
      />
    </label>
  );
}

/**
 * Menu of a column header: rename, sort, filter, insert, type, per-language
 * values, delete (only rename, sort and filter when fixed).
 */
export function ColumnMenu(props: Props) {
  const { column, view, anchor, actions, viewOnly = false, onInsert, onClose } = props;
  const fixed = viewOnly || (props.fixed ?? false);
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
      // The menu scrolls rather than running past the bottom of the window.
      style={{
        left: anchor.left,
        top: anchor.bottom + 4,
        maxHeight: window.innerHeight - anchor.bottom - 12,
      }}
    >
      {viewOnly ? null : renaming ? (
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
      {!viewOnly && <div className="menu-sep" role="separator" />}
      {item(
        t("table.sortUp"),
        () => view.sort(view.descending === false ? null : false),
        view.descending === false,
      )}
      {item(
        t("table.sortDown"),
        () => view.sort(view.descending === true ? null : true),
        view.descending === true,
      )}
      <FilterField view={view} />
      {view.setFrozen &&
        item(t("table.freeze"), () => view.setFrozen?.(!view.frozen), !!view.frozen)}
      {!fixed && (
        <>
          <div className="menu-sep" role="separator" />
          {item(t("table.insertLeft"), () => onInsert("left"))}
          {item(t("table.insertRight"), () => onInsert("right"))}
          <div className="menu-sep" role="separator" />
          {COLUMN_TYPES.map((type) =>
            item(t(`table.type.${type}`), () => actions.setType(type), column.type === type),
          )}
          {column.type === "choice" && (
            <ChoiceOptions options={column.options ?? []} onChange={actions.setOptions} />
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
