import { useState, type HTMLAttributes } from "react";
import { useI18n } from "../i18n/useI18n";
import { useHotkeyLabels } from "../keymap/useHotkeyLabel";
import { PopupMenu } from "../ui/PopupMenu";

interface MenuProps {
  at: { x: number; y: number };
  /** The row's number in the table, as its header shows it. */
  number: number;
  onInsert(below: boolean): void;
  onDelete(): void;
  onClose(): void;
}

/** Context menu of a row number: insert a row above or below, delete the row. */
function RowMenu({ at, number, onInsert, onDelete, onClose }: MenuProps) {
  const { t } = useI18n();
  const label = useHotkeyLabels();
  const hint = (id: Parameters<typeof label>[0]) => label(id) ?? "";
  return (
    <PopupMenu
      at={at}
      label={t("table.rowMenu", { number })}
      onClose={onClose}
      items={[
        {
          label: t("table.insertRowAbove"),
          hint: hint("table.insertRowAbove"),
          run: () => onInsert(false),
        },
        {
          label: t("table.insertRowBelow"),
          hint: hint("table.insertRowBelow"),
          run: () => onInsert(true),
        },
        { label: t("table.deleteRow"), run: onDelete, danger: true, separated: true },
      ]}
    />
  );
}

/** What the row-number menu can do with its row. */
export interface RowActions {
  insert(below: boolean): void;
  remove(): void;
}

interface NumberProps {
  number: number;
  /** Null for a read-only table: no row menu. */
  actions: RowActions | null;
  /** Click, drag and keyboard handlers of the number cell. */
  handlers: HTMLAttributes<HTMLElement>;
}

/** The row's number: picks the row, drags it, and opens the row menu on right-click. */
export function RowNumber({ number, actions, handlers }: NumberProps) {
  const { t } = useI18n();
  const [menuAt, setMenuAt] = useState<{ x: number; y: number } | null>(null);
  return (
    <th
      scope="row"
      className="tg-num"
      title={t("table.dragRow")}
      {...handlers}
      onContextMenu={(e) => {
        if (!actions) return;
        e.preventDefault();
        setMenuAt({ x: e.clientX, y: e.clientY });
      }}
    >
      {number}
      {menuAt && actions && (
        <RowMenu
          at={menuAt}
          number={number}
          onInsert={actions.insert}
          onDelete={actions.remove}
          onClose={() => setMenuAt(null)}
        />
      )}
    </th>
  );
}
