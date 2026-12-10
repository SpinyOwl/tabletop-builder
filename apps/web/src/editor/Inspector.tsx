import { findNode, type Binding, type Node } from "@ttb/core";
import { useStore } from "zustand";
import { useProjectStore } from "../state/context";
import { getComponent, setNodeBinding, setNodeProp, sideRoot } from "./commands";
import { useDataFields } from "./data/useDataFields";
import { useEditor } from "./editorStore";
import { ComponentInspector } from "./inspector/ComponentInspector";
import { NodeInspector } from "./inspector/NodeInspector";

export function Inspector({ componentId }: { componentId: string }) {
  const store = useProjectStore();
  const project = useStore(store, (s) => s.project)!;
  const { selection, side } = useEditor();
  const component = getComponent(project, componentId)!;
  const root = sideRoot(component, side);
  const nodes = root ? selection.map((id) => findNode(root, id)).filter((n): n is Node => !!n) : [];
  const sources = useDataFields(project, componentId);
  const set = (path: string, value: unknown) =>
    store
      .getState()
      .update((d) => setNodeProp(getComponent(d, componentId)!, side, selection, path, value));
  const bind = (prop: string, binding: Binding | undefined) =>
    store
      .getState()
      .update((d) => setNodeBinding(getComponent(d, componentId)!, side, selection, prop, binding));

  if (!root || nodes.length === 0) return <ComponentInspector component={component} />;
  return <NodeInspector root={root} nodes={nodes} set={set} sources={sources} bind={bind} />;
}
