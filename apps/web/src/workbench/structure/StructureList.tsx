import type { KeyboardEvent } from "react";
import type { LucideIcon } from "lucide-react";
import { Icon } from "../../ui/Icon";
import { Slot } from "../slots";

export interface StructureItem {
  key: string;
  label: string;
  /** A short muted note after the label, such as a column's type. */
  hint?: string | undefined;
  icon?: LucideIcon;
  depth?: number;
  selected?: boolean;
  onPick(): void;
}

const pickOnEnter = (item: StructureItem) => (e: KeyboardEvent) => {
  if (e.key !== "Enter" && e.key !== " ") return;
  e.preventDefault();
  item.onPick();
};

/**
 * The open tab's structure in the frame's Structure section: a flat or
 * indented list whose rows look like the component's layers. A click on a
 * row shows that part of the tab (a place in code, a column, a card).
 */
export function StructureList({
  title,
  items,
  empty,
}: {
  title: string;
  items: readonly StructureItem[];
  empty: string;
}) {
  return (
    <Slot name="outline">
      <div className="layers">
        <div className="layers-head">
          <h2 className="label">{title}</h2>
          <span className="layers-count">{items.length}</span>
        </div>
        {items.length === 0 && <p className="muted pad">{empty}</p>}
        <ul role="tree" aria-label={title} className="layers-list">
          {items.map((item) => (
            <li
              key={item.key}
              role="treeitem"
              aria-selected={!!item.selected}
              tabIndex={0}
              className="layer"
              style={{ paddingLeft: 8 + (item.depth ?? 0) * 14 }}
              onClick={item.onPick}
              onKeyDown={pickOnEnter(item)}
            >
              {item.icon && (
                <span className="layer-icon" aria-hidden>
                  <Icon of={item.icon} size={14} />
                </span>
              )}
              <span className="layer-name">{item.label}</span>
              {item.hint && <span className="layer-hint">{item.hint}</span>}
            </li>
          ))}
        </ul>
      </div>
    </Slot>
  );
}
