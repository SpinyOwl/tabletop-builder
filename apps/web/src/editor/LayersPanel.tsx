import { walk, type Template, type Node } from "@ttb/core";
import { useStore } from "zustand";
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Eye,
  EyeOff,
  Lock,
  LockOpen,
} from "lucide-react";
import { useI18n } from "../i18n/useI18n";
import { useProjectStore } from "../state/context";
import { bindingLabel } from "./bindingLabel";
import { getTemplate, reorder, sideRoot } from "./commands";
import { useEditor, type Side } from "./editorStore";
import { insertionParent } from "./plies/plyFrames";
import { usePlyEditor } from "./plies/plyStore";
import { InsertMenu } from "./InsertMenu";
import type { Rig } from "./insertables";
import { NODE_ICONS } from "./nodeIcons";
import { layerLabel } from "./nodeLabel";
import { DeletedLayers } from "./preview/DeletedLayers";
import { isAddedHere, type EditTarget } from "./preview/editTarget";
import { Icon } from "../ui/Icon";
import { useStoredFlag } from "../workbench/useStoredFlag";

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

/** The group whose elements the list shows: the side's root, or the active layer on a layered face. */
function useListedRoot(template: Template, side: Side) {
  const chosenPly = usePlyEditor((s) => s.active);
  const sideTop = sideRoot(template, side);
  const root = sideTop && insertionParent(template, side, sideTop, chosenPly);
  return { root, plyName: root === sideTop ? undefined : root?.name };
}

/** The active layer's name after the panel title. */
function PlyTag({ name }: { name: string | undefined }) {
  return name ? <span className="layers-count">· {name}</span> : null;
}

interface Props {
  templateId: string;
  onInsert(nodes: Node[], rig?: Rig): void;
  /** What to list instead of the stored template (a variant over its base, one card). */
  shown?: Template | undefined;
  /** Where edits go (a variant's or card's differences while active); the project store by default. */
  edits?: EditTarget | undefined;
}

export function LayersPanel({ templateId, onInsert, shown, edits }: Props) {
  const store = useProjectStore();
  const [open, setOpen] = useStoredFlag("layers.open", true);
  const project = useStore(store, (s) => s.project)!;
  const { selection, side } = useEditor();
  const { t } = useI18n();
  const { root, plyName } = useListedRoot(shown ?? getTemplate(project, templateId)!, side);
  const apply = edits?.update ?? store.getState().update;

  const update = (id: string, fn: (n: Node) => void) =>
    apply((d) => {
      walk(sideRoot(getTemplate(d, templateId)!, side)!, (n) => {
        if (n.id === id) fn(n);
      });
    });

  const move = (delta: number) =>
    apply((d) => {
      for (const id of selection) reorder(getTemplate(d, templateId)!, side, id, delta);
    });

  const rows = root ? layerRows(root) : [];
  return (
    <div className={open ? "layers" : "layers collapsed"}>
      <div className="layers-head">
        <h2 className="label">
          <button
            type="button"
            className="layers-toggle"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            <Icon of={open ? ChevronDown : ChevronRight} size={14} />
            {t("editor.layers")}
            <PlyTag name={plyName} />
          </button>
        </h2>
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
        {root && <InsertMenu onInsert={onInsert} />}
      </div>
      {open && (
        <>
          {!root && <p className="muted pad">{t("editor.noBack")}</p>}
          {root && rows.length === 0 && <p className="muted pad">{t("editor.noLayers")}</p>}
          <ul role="tree" aria-label={t("editor.layers")} className="layers-list">
            {rows.map(({ node, depth }) => (
              <LayerRow
                key={node.id}
                node={node}
                depth={depth}
                onUpdate={update}
                added={!!edits && isAddedHere(edits, node.id)}
              />
            ))}
          </ul>
          {edits && <DeletedLayers target={edits} />}
        </>
      )}
    </div>
  );
}

function LayerRow({
  node,
  depth,
  onUpdate,
  added,
}: Row & { onUpdate: (id: string, fn: (n: Node) => void) => void; added: boolean }) {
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
      <span className="layer-name">{layerLabel(node, t)}</span>
      {added && (
        <span className="layer-added" title={t("override.addedHint")}>
          {t("override.added")}
        </span>
      )}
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
