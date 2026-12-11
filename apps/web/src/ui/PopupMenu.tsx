import { useEffect, useRef } from "react";
import { Check } from "lucide-react";
import { Icon } from "./Icon";
import type { MenuEntry } from "./MenuButton";
import { ENTRIES_SELECTOR, moveFocus } from "./menuFocus";
import { useDismiss } from "./useDismiss";

/** The entries of a menu; picking one calls `onPick` first, then runs it. */
export function MenuItems({ items, onPick }: { items: readonly MenuEntry[]; onPick(): void }) {
  return items.map((item, i) => [
    item.separated && <div key={`sep${i}`} className="menu-sep" role="separator" />,
    <button
      key={`${i}:${item.label}`}
      type="button"
      role={item.checked === undefined ? "menuitem" : "menuitemcheckbox"}
      aria-checked={item.checked}
      className={item.danger ? "menu-item danger" : "menu-item"}
      title={item.title}
      onClick={() => {
        onPick();
        void item.run();
      }}
    >
      {item.label}
      {item.hint && <kbd className="menu-hint">{item.hint}</kbd>}
      {item.checked && (
        <span className="menu-check">
          <Icon of={Check} size={14} />
        </span>
      )}
    </button>,
  ]);
}

interface Props {
  /** Viewport point of the menu's top-left corner. */
  at: { x: number; y: number };
  label: string;
  items: readonly MenuEntry[];
  onClose(): void;
}

/** A context menu at a point; closes after a pick, on Escape or a click outside. */
export function PopupMenu({ at, label, items, onClose }: Props) {
  const root = useRef<HTMLDivElement>(null);
  useDismiss(root, true, onClose);
  useEffect(() => root.current?.querySelector<HTMLElement>(ENTRIES_SELECTOR)?.focus(), []);
  return (
    <div
      ref={root}
      className="menu popup-menu"
      role="menu"
      aria-label={label}
      style={{ left: at.x, top: at.y }}
      onKeyDown={moveFocus}
    >
      <MenuItems items={items} onPick={onClose} />
    </div>
  );
}
