import { walk, type Node } from "@ttb/core";
import { useStore } from "zustand";
import { ArrowDown, ArrowUp, Eye, EyeOff, Lock, LockOpen } from "lucide-react";
import { useI18n } from "../i18n/useI18n";
import { useProjectStore } from "../state/context";
import { bindingLabel } from "./bindingLabel";
import { getComponent, reorder, sideRoot } from "./commands";
import { useEditor } from "./editorStore";
import { NODE_ICONS } from "./nodeIcons";
import { Icon } from "../ui/Icon";

interface Row {
  node: Node;
  depth: number;
}

/** Flattens the side's tree; top of the list = front-most, as in drawing apps. */
function layerRows(root: Node): Row[] {
  const rows: Row[] = [];
  const visit = (n: Node, depth: number) => {
    const kids =
      n.type === "group" ? [...n.children].reverse() : n.type === "repeat" ? [n.child] : [];
    for (const c of kids) {
      rows.push({ node: c, depth });
      visit(c, depth + 1);
    }
  };
  visit(root, 0);
  return rows;
}

export function LayersPanel({ componentId }: { componentId: string }) {
  const store = useProjectStore();
  const project = useStore(store, (s) => s.project)!;
  const { selection, side } = useEditor();
  const { t } = useI18n();
  const root = sideRoot(getComponent(project, componentId)!, side);

  const update = (id: string, fn: (n: Node) => void) =>
    store.getState().update((d) => {
      walk(sideRoot(getComponent(d, componentId)!, side)!, (n) => {
        if (n.id === id) fn(n);
      });
    });

  const move = (delta: number) =>
    store.getState().update((d) => {
      for (const id of selection) reorder(getComponent(d, componentId)!, side, id, delta);
    });

  const rows = root ? layerRows(root) : [];
  return (
    <div className="layers">
      <div className="layers-head">
        <h2 className="label">{t("editor.layers")}</h2>
        <button
          type="button"
          className="icon-btn"
          title={t("editor.forward")}
          disabled={!root || !selection.length}
          onClick={() => move(1)}
        >
          <Icon of={ArrowUp} size={14} />
        </button>
        <button
          type="button"
          className="icon-btn"
          title={t("editor.backward")}
          disabled={!root || !selection.length}
          onClick={() => move(-1)}
        >
          <Icon of={ArrowDown} size={14} />
        </button>
      </div>
      {!root && <p className="muted pad">{t("editor.noBack")}</p>}
      {root && rows.length === 0 && <p className="muted pad">{t("editor.noLayers")}</p>}
      <ul role="tree" aria-label={t("editor.layers")} className="layers-list">
        {rows.map(({ node, depth }) => (
          <LayerRow key={node.id} node={node} depth={depth} onUpdate={update} />
        ))}
      </ul>
    </div>
  );
}

function LayerRow({
  node,
  depth,
  onUpdate,
}: Row & { onUpdate: (id: string, fn: (n: Node) => void) => void }) {
  const { selection, select, toggle } = useEditor();
  const { t } = useI18n();
  const selected = selection.includes(node.id);
  const bound = bindingLabel(node);
  return (
    <li
      role="treeitem"
      aria-selected={selected}
      className={`layer${node.visible ? "" : " hidden"}`}
      style={{ paddingLeft: 8 + depth * 14 }}
      onClick={(e) => (e.shiftKey || e.metaKey || e.ctrlKey ? toggle(node.id) : select([node.id]))}
    >
      <span className="layer-icon" aria-hidden>
        <Icon of={NODE_ICONS[node.type]} size={14} />
      </span>
      <span className="layer-name">{node.name || t(`node.${node.type}`)}</span>
      {bound !== null && (
        <span className="layer-bound" title={t("editor.bound")}>
          {bound ? `{${bound}}` : "{…}"}
        </span>
      )}
      <span className="layer-acts">
        <button
          type="button"
          className={`icon-btn${node.visible ? "" : " on"}`}
          title={node.visible ? t("editor.hide") : t("editor.show")}
          aria-pressed={!node.visible}
          onClick={(e) => {
            e.stopPropagation();
            onUpdate(node.id, (n) => void (n.visible = !n.visible));
          }}
        >
          <Icon of={node.visible ? Eye : EyeOff} size={14} />
        </button>
        <button
          type="button"
          className={`icon-btn${node.locked ? " on" : ""}`}
          title={node.locked ? t("editor.unlock") : t("editor.lock")}
          aria-pressed={node.locked}
          onClick={(e) => {
            e.stopPropagation();
            onUpdate(node.id, (n) => void (n.locked = !n.locked));
          }}
        >
          <Icon of={node.locked ? Lock : LockOpen} size={14} />
        </button>
      </span>
    </li>
  );
}
