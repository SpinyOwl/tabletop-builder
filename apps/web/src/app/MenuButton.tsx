import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { CheckIcon } from "./icons";

export interface MenuOption<T extends string> {
  value: T;
  label: string;
  icon?: ReactNode;
}

interface Props<T extends string> {
  /** Accessible name of the button, e.g. "Language". */
  label: string;
  /** Button content: an icon, optionally with a short value. */
  children: ReactNode;
  value: T;
  options: readonly MenuOption<T>[];
  onChange(value: T): void;
}

/** Closes the menu on a click outside it or on Escape. */
function useDismiss(root: React.RefObject<HTMLElement | null>, open: boolean, close: () => void) {
  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as globalThis.Node)) close();
    };
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [root, open, close]);
}

const STEP: Record<string, number> = { ArrowDown: 1, ArrowUp: -1 };

/** Moves focus between menu items with the arrow keys, wrapping around. */
function moveFocus(e: KeyboardEvent<HTMLElement>) {
  const step = STEP[e.key];
  if (!step) return;
  e.preventDefault();
  const items = [...e.currentTarget.querySelectorAll<HTMLElement>("[role=menuitemradio]")];
  const at = items.indexOf(document.activeElement as HTMLElement);
  items[(at + step + items.length) % items.length]?.focus();
}

/** Icon button that opens a pop-up list with one choice. */
export function MenuButton<T extends string>(props: Props<T>) {
  const { label, children, value, options, onChange } = props;
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const close = () => setOpen(false);
  useDismiss(root, open, close);

  useEffect(() => {
    if (open) root.current?.querySelector<HTMLElement>("[aria-checked=true]")?.focus();
  }, [open]);

  const choose = (v: T) => {
    onChange(v);
    close();
  };

  return (
    <div className="menu-root" ref={root}>
      <button
        type="button"
        className="menu-button"
        aria-label={label}
        title={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((o) => !o)}
      >
        {children}
      </button>
      {open && (
        <div id={menuId} className="menu" role="menu" aria-label={label} onKeyDown={moveFocus}>
          {options.map((o) => (
            <button
              key={o.value}
              type="button"
              role="menuitemradio"
              aria-checked={o.value === value}
              className="menu-item"
              onClick={() => choose(o.value)}
            >
              {o.icon}
              <span className="grow">{o.label}</span>
              {o.value === value && <CheckIcon />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
