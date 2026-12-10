import { findNode, type Binding, type Component, type Node } from "@ttb/core";
import { useStore } from "zustand";
import { useI18n } from "../i18n/useI18n";
import { useProjectStore } from "../state/context";
import { getComponent, setNodeBinding, setNodeProp, sideRoot } from "./commands";
import { useDataFields } from "./data/useDataFields";
import type { EditTarget } from "./preview/editTarget";
import { OverrideBar } from "./preview/OverrideBar";
import { useEditor } from "./editorStore";
import { ComponentInspector } from "./inspector/ComponentInspector";
import { NodeInspector } from "./inspector/NodeInspector";
import { PartSection } from "./inspector/PartSection";

interface Props {
  componentId: string;
  edits: EditTarget;
  /** True when edits go to a deck card, false for a variant or the template. */
  cardOnly: boolean;
  /** The previewed card's own copy while editing only that card. */
  shown: Component | undefined;
}

export function Inspector({ componentId, edits, cardOnly, shown }: Props) {
  const { t } = useI18n();
  const store = useProjectStore();
  const project = useStore(store, (s) => s.project)!;
  const { selection, side } = useEditor();
  const component = shown ?? getComponent(project, componentId)!;
  const root = sideRoot(component, side);
  const nodes = root ? selection.map((id) => findNode(root, id)).filter((n): n is Node => !!n) : [];
  const sources = useDataFields(project, componentId);
  const set = (path: string, value: unknown) =>
    edits.update((d) => setNodeProp(getComponent(d, componentId)!, side, selection, path, value));
  const bind = (prop: string, binding: Binding | undefined) =>
    edits.update((d) =>
      setNodeBinding(getComponent(d, componentId)!, side, selection, prop, binding),
    );

  if (!root || nodes.length === 0) return <ComponentInspector component={component} />;
  return (
    <>
      <OverrideBar
        target={edits}
        nodeIds={nodes.map((n) => n.id)}
        title={t(cardOnly ? "override.title" : "variant.title")}
        resetLabel={t(cardOnly ? "override.reset" : "variant.reset")}
        inherited={t(cardOnly ? "override.none" : "variant.none")}
      />
      {side === "face" && !cardOnly && !shown && (
        <PartSection component={component} selection={selection} />
      )}
      <NodeInspector root={root} nodes={nodes} set={set} sources={sources} bind={bind} />
    </>
  );
}
