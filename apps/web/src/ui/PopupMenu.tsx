import { useEffect, useRef, type KeyboardEvent } from "react";
import type { MenuEntry } from "./MenuButton";
import { useDismiss } from "./useDismiss";

/** The entries of a menu; picking one calls `onPick` first, then runs it. */
export function MenuItems({ items, onPick }: { items: readonly MenuEntry[]; onPick(): void }) {
  return items.map((item, i) => [
    item.separated && <div key={`sep${i}`} className="menu-sep" role="separator" />,
    <button
      key={`${i}:${item.label}`}
      type="button"
      role="menuitem"
      className={item.danger ? "menu-item danger" : "menu-item"}
      title={item.title}
      onClick={() => {
        onPick();
        void item.run();
      }}
    >
      {item.label}
      {item.hint && <kbd className="menu-hint">{item.hint}</kbd>}
    </button>,
  ]);
}

/** ↑ ↓ Home End move focus between the menu's entries. */
function moveFocus(e: KeyboardEvent<HTMLElement>) {
  const entries = [...e.currentTarget.querySelectorAll<HTMLElement>('[role="menuitem"]')];
  const at = entries.indexOf(document.activeElement as HTMLElement);
  const next = {
    ArrowDown: (at + 1) % entries.length,
    ArrowUp: (at - 1 + entries.length) % entries.length,
    Home: 0,
    End: entries.length - 1,
  }[e.key];
  if (next === undefined) return;
  e.preventDefault();
  entries[next]?.focus();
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
  useEffect(() => root.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus(), []);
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
