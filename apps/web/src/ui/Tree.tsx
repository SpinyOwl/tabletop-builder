import { useRef, useState, type KeyboardEvent, type LiHTMLAttributes, type ReactNode } from "react";
import { treeKeyMove, visibleRows, type TreeLike } from "./treeNav";

interface Props<T extends TreeLike<T>> {
  label: string;
  nodes: readonly T[];
  expanded: ReadonlySet<string>;
  onToggle(key: string, open: boolean): void;
  /** Row of the resource shown in the work area. */
  activeKey?: string | undefined;
  onOpen(node: T): void;
  /** Double click: open and keep open. */
  onPin(node: T): void;
  renderRow(node: T): ReactNode;
  /** Keys a row handles itself (F2, Delete…); call preventDefault to keep them. */
  onRowKey?(e: KeyboardEvent, node: T): void;
  /** Right click or the context-menu key on a row. */
  onMenu?(node: T, at: { x: number; y: number }): void;
  /** Extra attributes for a row, e.g. drag and drop handlers. */
  rowProps?(node: T): LiHTMLAttributes<HTMLLIElement>;
}

/** An ARIA tree with one tab stop; arrows move and expand, Enter opens. */
export function Tree<T extends TreeLike<T>>(props: Props<T>) {
  const { label, nodes, expanded, onToggle, activeKey, onOpen, onPin, renderRow } = props;
  const { onRowKey, onMenu, rowProps } = props;
  const rows = visibleRows(nodes, expanded);
  const [focused, setFocused] = useState<string | undefined>();
  const tabStop = rows.some((r) => r.node.key === focused) ? focused : rows[0]?.node.key;
  const items = useRef(new Map<string, HTMLLIElement>());

  const focus = (key: string) => {
    setFocused(key);
    items.current.get(key)?.focus();
  };

  const onKey = (e: KeyboardEvent<HTMLLIElement>, node: T) => {
    if (e.target !== e.currentTarget) return;
    onRowKey?.(e, node);
    if (e.defaultPrevented) return;
    if (e.key === "ContextMenu" || (e.shiftKey && e.key === "F10")) {
      e.preventDefault();
      const box = e.currentTarget.getBoundingClientRect();
      return onMenu?.(node, { x: box.left + 24, y: box.bottom });
    }
    if (e.key === "Enter") return onOpen(node);
    const move = treeKeyMove(rows, node.key, e.key, expanded);
    if (!move) return;
    e.preventDefault();
    if (move.kind === "focus") focus(move.key);
    else onToggle(move.key, move.kind === "expand");
  };

  return (
    <ul role="tree" aria-label={label} className="tree">
      {rows.map(({ node, level }) => {
        const branch = node.children.length > 0;
        const open = expanded.has(node.key);
        const extra = rowProps?.(node) ?? {};
        return (
          <li
            {...extra}
            key={node.key}
            ref={(el) =>
              void (el ? items.current.set(node.key, el) : items.current.delete(node.key))
            }
            role="treeitem"
            aria-level={level}
            aria-expanded={branch ? open : undefined}
            aria-selected={node.key === activeKey}
            tabIndex={node.key === tabStop ? 0 : -1}
            className={extra.className ? `tree-row ${extra.className}` : "tree-row"}
            style={{ paddingLeft: level * 12 }}
            onFocus={() => setFocused(node.key)}
            onKeyDown={(e) => onKey(e, node)}
            onClick={() => onOpen(node)}
            onDoubleClick={() => onPin(node)}
            onContextMenu={(e) => {
              e.preventDefault();
              onMenu?.(node, { x: e.clientX, y: e.clientY });
            }}
          >
            <span
              className="tree-twisty"
              aria-hidden
              onClick={(e) => {
                e.stopPropagation();
                if (branch) onToggle(node.key, !open);
              }}
            >
              {branch ? (open ? "▾" : "▸") : ""}
            </span>
            {renderRow(node)}
          </li>
        );
      })}
    </ul>
  );
}
