import {
  Children,
  Fragment,
  isValidElement,
  useLayoutEffect,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import { Ellipsis } from "lucide-react";
import { useI18n } from "../i18n/useI18n";
import { Icon } from "./Icon";
import { fittingCount } from "./overflowFit";
import { useDismiss } from "./useDismiss";

const GAP = 8;
const MORE = 32;

/** The children as a flat list: fragments opened, empty slots dropped. */
function itemsOf(children: ReactNode): ReactNode[] {
  return Children.toArray(children).flatMap((child) =>
    isValidElement(child) && child.type === Fragment
      ? itemsOf((child as ReactElement<{ children?: ReactNode }>).props.children)
      : [child],
  );
}

/** Measures the shown items and works out how many fit the row's width. */
function useFitting(count: number) {
  const row = useRef<HTMLDivElement>(null);
  const widths = useRef<number[]>([]);
  const [shown, setShown] = useState(count);
  useLayoutEffect(() => {
    const el = row.current;
    if (!el) return;
    const fit = () => {
      el.querySelectorAll<HTMLElement>(":scope > .tb-item").forEach((item, i) => {
        widths.current[i] = item.getBoundingClientRect().width;
      });
      const known = widths.current.slice(0, count);
      // Not laid out yet (or no layout at all): keep everything in the bar.
      if (known.length < count || el.clientWidth === 0) return setShown(count);
      setShown(fittingCount(known, el.clientWidth, GAP, MORE));
    };
    fit();
    // Without ResizeObserver (jsdom) every item simply stays in the bar.
    if (typeof ResizeObserver === "undefined") return;
    const watch = new ResizeObserver(fit);
    watch.observe(el);
    return () => watch.disconnect();
  }, [count]);
  return { row, shown };
}

/**
 * The end of a tool bar that never clips: what doesn't fit moves, last first,
 * into a «⋯» menu, the same on every tab.
 */
export function ToolbarOverflow({
  children,
  align = "start",
}: {
  children: ReactNode;
  /** "end" keeps the items at the bar's right edge. */
  align?: "start" | "end";
}) {
  const { t } = useI18n();
  const items = itemsOf(children);
  const { row, shown } = useFitting(items.length);
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useDismiss(root, open, () => setOpen(false));
  const hidden = items.slice(shown);
  return (
    <div className={`tb-overflow ${align}`} ref={row}>
      {items.slice(0, shown).map((item, i) => (
        <div key={i} className="tb-item">
          {item}
        </div>
      ))}
      {hidden.length > 0 && (
        <div className="menu-root" ref={root}>
          <button
            type="button"
            className="icon-btn"
            aria-label={t("toolbar.overflow")}
            title={t("toolbar.overflow")}
            aria-haspopup="true"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            <Icon of={Ellipsis} size={16} />
          </button>
          {open && (
            <div
              className="tb-more"
              role="group"
              aria-label={t("toolbar.overflow")}
              onClick={(e) => {
                // Items that act at once (not toggles or pickers) opt in to close the menu.
                if ((e.target as Element).closest("[data-closes-menu]")) setOpen(false);
              }}
            >
              {hidden.map((item, i) => (
                <div key={i} className="tb-more-item">
                  {item}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
