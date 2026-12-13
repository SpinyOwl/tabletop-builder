import { findNode, type Binding, type GroupNode, type Template, type Node } from "@ttb/core";
import { useStore } from "zustand";
import { useI18n } from "../i18n/useI18n";
import { useProjectStore } from "../state/context";
import { getTemplate, setNodeBinding, sideRoot } from "./commands";
import { useDataFields } from "./data/useDataFields";
import type { EditTarget } from "./preview/editTarget";
import { OverrideBar } from "./preview/OverrideBar";
import { useEditor, type Side } from "./editorStore";
import { TemplateInspector } from "./inspector/TemplateInspector";
import { NodeInspector } from "./inspector/NodeInspector";
import { PartSection } from "./inspector/PartSection";
import { FigureShapeButton } from "./inspector/FigureShapeButton";
import { nodeSetter } from "./inspector/types";
import { NodePlyField } from "./inspector/NodePlyField";
import { PlySection } from "./inspector/PlySection";
import { activePlyOf } from "./plies/plyFrames";
import { usePlyEditor } from "./plies/plyStore";

interface Props {
  templateId: string;
  edits: EditTarget;
  /** True when edits go to a deck card, false for a variant or the template. */
  cardOnly: boolean;
  /** The previewed card's own copy while editing only that card. */
  shown: Template | undefined;
}

export function Inspector({ templateId, edits, cardOnly, shown }: Props) {
  const { t } = useI18n();
  const store = useProjectStore();
  const project = useStore(store, (s) => s.project)!;
  const { selection, side } = useEditor();
  const template = shown ?? getTemplate(project, templateId)!;
  const root = sideRoot(template, side);
  const nodes = root ? selection.map((id) => findNode(root, id)).filter((n): n is Node => !!n) : [];
  const sources = useDataFields(project, templateId);
  const set = nodeSetter(edits.update, templateId, side, selection);
  const bind = (prop: string, binding: Binding | undefined) =>
    edits.update((d) =>
      setNodeBinding(getTemplate(d, templateId)!, side, selection, prop, binding),
    );

  const editStored = (fn: (c: Template) => void) =>
    store.getState().update((d) => fn(getTemplate(d, templateId)!));
  const layered = side === "face" && !cardOnly && !shown;

  if (!root || nodes.length === 0)
    return (
      <>
        {layered && <ActivePlySection template={template} edit={editStored} />}
        <TemplateInspector template={template} />
      </>
    );
  return (
    <>
      <OverrideBar
        target={edits}
        nodeIds={nodes.map((n) => n.id)}
        title={t(cardOnly ? "override.title" : "variant.title")}
        resetLabel={t(cardOnly ? "override.reset" : "variant.reset")}
        inherited={t(cardOnly ? "override.none" : "variant.none")}
      />
      {layered && <NodePlyField template={template} selection={selection} edit={editStored} />}
      {layered && <PartSection template={template} selection={selection} />}
      {layered && nodes.length === 1 && <FigureShapeButton template={template} node={nodes[0]!} />}
      <NodeInspector
        root={root}
        nodes={nodes}
        set={set}
        sources={sources}
        bind={bind}
        editSide={sideEditor(edits, templateId, side)}
      />
    </>
  );
}

/**
 * Structural edits of the side's root, as one undo step. Variant and card
 * differences track moves between groups only, not into or out of a repeat,
 * so these are offered on the template alone.
 */
function sideEditor(edits: EditTarget, templateId: string, side: Side) {
  if (edits.active) return undefined;
  return (recipe: (root: GroupNode) => void) =>
    edits.update((d) => {
      const root = sideRoot(getTemplate(d, templateId)!, side);
      if (root) recipe(root);
    });
}

/** Properties of the active layer while nothing is selected on a layered face. */
function ActivePlySection({
  template,
  edit,
}: {
  template: Template;
  edit(fn: (c: Template) => void): void;
}) {
  const chosen = usePlyEditor((s) => s.active);
  const id = activePlyOf(template, chosen);
  const ply = template.plies.find((p) => p.id === id);
  if (!ply || template.plies.length < 2) return null;
  return (
    <div className="inspector">
      <PlySection template={template} ply={ply} edit={edit} />
    </div>
  );
}
