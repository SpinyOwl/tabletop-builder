import { useRef, useState, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Icon } from "./Icon";
import { useDismiss } from "./useDismiss";

export interface MenuEntry {
  label: string;
  run(): unknown;
  danger?: boolean;
  /** Tooltip, e.g. what clicking a trashed row does. */
  title?: string;
  /** Draws a separator above the entry. */
  separated?: boolean;
}

interface Props {
  icon: LucideIcon;
  label: string;
  items: MenuEntry[];
  /** Icon-only button (label becomes the tooltip) instead of a small labelled one. */
  iconOnly?: boolean;
  disabled?: boolean;
  /** Extra content shown next to the menu, e.g. a toast after an action. */
  after?: ReactNode;
}

/** A button that opens a short menu below it; picking an entry closes the menu. */
export function MenuButton({ icon, label, items, iconOnly, disabled, after }: Props) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useDismiss(root, open, () => setOpen(false));
  return (
    <div className="menu-root" ref={root}>
      <button
        type="button"
        className={iconOnly ? "icon-btn" : "btn small"}
        aria-label={iconOnly ? label : undefined}
        title={iconOnly ? label : undefined}
        aria-haspopup="menu"
        aria-expanded={open}
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
      >
        <Icon of={icon} size={iconOnly ? 16 : 14} />
        {!iconOnly && label}
      </button>
      {open && (
        <div className="menu" role="menu" aria-label={label}>
          {items.map((item, i) => [
            item.separated && <div key={`sep${i}`} className="menu-sep" role="separator" />,
            <button
              key={`${i}:${item.label}`}
              type="button"
              role="menuitem"
              className={item.danger ? "menu-item danger" : "menu-item"}
              title={item.title}
              onClick={() => {
                setOpen(false);
                void item.run();
              }}
            >
              {item.label}
            </button>,
          ])}
        </div>
      )}
      {after}
    </div>
  );
}
