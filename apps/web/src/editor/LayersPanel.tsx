import { walk, type Node } from "@ttb/core";
import { useStore } from "zustand";
import { Eye, EyeOff, Link, Lock, LockOpen } from "lucide-react";
import { useI18n } from "../i18n/useI18n";
import { useProjectStore } from "../state/context";
import { getComponent, reorder, sideRoot } from "./commands";
import { useEditor } from "./editorStore";
import { NODE_ICONS } from "./nodeIcons";
import { Icon } from "../ui/Icon";

function isBound(n: Node): boolean {
  if (Object.keys(n.bind).length) return true;
  return n.type === "text" && n.content.some((r) => r.t === "field");
}

export function LayersPanel({ componentId }: { componentId: string }) {
  const store = useProjectStore();
  const project = useStore(store, (s) => s.project)!;
  const { selection, side, select, toggle } = useEditor();
  const { t } = useI18n();
  const root = sideRoot(getComponent(project, componentId)!, side);
  if (!root) return <p className="muted pad">{t("editor.noBack")}</p>;

  const rows: { node: Node; depth: number }[] = [];
  const visit = (n: Node, depth: number) => {
    // Top of the list = front-most, as in drawing apps.
    const kids =
      n.type === "group" ? [...n.children].reverse() : n.type === "repeat" ? [n.child] : [];
    for (const c of kids) {
      rows.push({ node: c, depth });
      visit(c, depth + 1);
    }
  };
  visit(root, 0);

  const update = (fn: (n: Node) => void, id: string) =>
    store.getState().update((d) => {
      const r = sideRoot(getComponent(d, componentId)!, side)!;
      walk(r, (n) => {
        if (n.id === id) fn(n);
      });
    });

  const move = (delta: number) =>
    store.getState().update((d) => {
      for (const id of selection) reorder(getComponent(d, componentId)!, side, id, delta);
    });

  return (
    <div className="layers">
      <div className="panel-tools">
        <button
          type="button"
          className="icon-btn"
          title={t("editor.forward")}
          disabled={!selection.length}
          onClick={() => move(1)}
        >
          ↑
        </button>
        <button
          type="button"
          className="icon-btn"
          title={t("editor.backward")}
          disabled={!selection.length}
          onClick={() => move(-1)}
        >
          ↓
        </button>
      </div>
      {rows.length === 0 && <p className="muted pad">{t("editor.noLayers")}</p>}
      <ul role="tree" aria-label={t("editor.layers")}>
        {rows.map(({ node, depth }) => (
          <li
            key={node.id}
            role="treeitem"
            aria-selected={selection.includes(node.id)}
            className={`layer${selection.includes(node.id) ? " selected" : ""}${node.visible ? "" : " hidden"}`}
            style={{ paddingLeft: 8 + depth * 14 }}
            onClick={(e) =>
              e.shiftKey || e.metaKey || e.ctrlKey ? toggle(node.id) : select([node.id])
            }
          >
            <span className="layer-icon" aria-hidden>
              <Icon of={NODE_ICONS[node.type]} />
            </span>
            <span className="layer-name">{node.name || t(`node.${node.type}`)}</span>
            {isBound(node) && (
              <span className="layer-bound" title={t("editor.bound")}>
                <Icon of={Link} size={14} />
              </span>
            )}
            <button
              type="button"
              className="icon-btn"
              title={node.visible ? t("editor.hide") : t("editor.show")}
              aria-pressed={!node.visible}
              onClick={(e) => {
                e.stopPropagation();
                update((n) => void (n.visible = !n.visible), node.id);
              }}
            >
              <Icon of={node.visible ? Eye : EyeOff} size={14} />
            </button>
            <button
              type="button"
              className="icon-btn"
              title={node.locked ? t("editor.unlock") : t("editor.lock")}
              aria-pressed={node.locked}
              onClick={(e) => {
                e.stopPropagation();
                update((n) => void (n.locked = !n.locked), node.id);
              }}
            >
              <Icon of={node.locked ? Lock : LockOpen} size={14} />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
