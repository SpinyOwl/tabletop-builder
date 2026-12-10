import { findNode, type Binding, type Component, type Node } from "@ttb/core";
import { useStore } from "zustand";
import { useProjectStore } from "../state/context";
import { getComponent, setNodeBinding, setNodeProp, sideRoot } from "./commands";
import { useDataFields } from "./data/useDataFields";
import { CardOverrideBar } from "./preview/CardOverrideBar";
import type { CardEdits } from "./preview/useCardEdits";
import { useEditor } from "./editorStore";
import { ComponentInspector } from "./inspector/ComponentInspector";
import { NodeInspector } from "./inspector/NodeInspector";

interface Props {
  componentId: string;
  edits: CardEdits;
  /** The previewed card's own copy while editing only that card. */
  shown: Component | undefined;
}

export function Inspector({ componentId, edits, shown }: Props) {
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
      <CardOverrideBar edits={edits} nodeIds={nodes.map((n) => n.id)} />
      <NodeInspector root={root} nodes={nodes} set={set} sources={sources} bind={bind} />
    </>
  );
}
