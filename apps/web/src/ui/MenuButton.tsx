import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Icon } from "./Icon";
import { MenuItems } from "./PopupMenu";
import { useDismiss } from "./useDismiss";

export interface MenuEntry {
  label: string;
  run(): unknown;
  danger?: boolean;
  /** Tooltip, e.g. what clicking a trashed row does. */
  title?: string;
  /** Draws a separator above the entry. */
  separated?: boolean;
  /** Keyboard shortcut shown dimmed on the right. */
  hint?: string;
  /** An on/off option: shown as a checkbox entry with a tick when on. */
  checked?: boolean;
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
  /** A count drawn on an icon-only button, e.g. rows in the trash. */
  badge?: number;
}

/** Bottom edge of what can show `el`: the window, or a scrolling box around it. */
function visibleBottom(el: HTMLElement): number {
  let bottom = window.innerHeight;
  for (let box = el.parentElement; box; box = box.parentElement) {
    if (getComputedStyle(box).overflowY !== "visible") {
      bottom = Math.min(bottom, box.getBoundingClientRect().bottom);
    }
  }
  return bottom;
}

/** Placement of a menu above its button instead of below. */
const OPEN_UP = { top: "auto", bottom: "calc(100% + 6px)" } as const;

/** Whether an open menu should flip above its button to stay in view. */
function useOpensUp(open: boolean) {
  const menu = useRef<HTMLDivElement>(null);
  const [up, setUp] = useState(false);
  useLayoutEffect(() => {
    const el = menu.current;
    if (!open || !el) return setUp(false);
    const below = el.getBoundingClientRect().bottom > visibleBottom(el);
    const room = el.parentElement!.getBoundingClientRect().top - el.offsetHeight;
    setUp(below && room > 0);
  }, [open]);
  return { menu, up };
}

/** A button that opens a short menu below it; picking an entry closes the menu. */
export function MenuButton(props: Props) {
  const { icon, label, items, iconOnly, disabled, after, badge } = props;
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useDismiss(root, open, () => setOpen(false));
  const { menu, up } = useOpensUp(open);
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
        {badge !== undefined && <span className="badge">{badge}</span>}
      </button>
      {open && (
        <div
          ref={menu}
          className="menu"
          role="menu"
          aria-label={label}
          style={up ? OPEN_UP : undefined}
        >
          <MenuItems items={items} onPick={() => setOpen(false)} />
        </div>
      )}
      {after}
    </div>
  );
}
