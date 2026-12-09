import { findNode, type Node } from "@ttb/core";
import { useStore } from "zustand";
import { useProjectStore } from "../state/context";
import { getComponent, setNodeProp, sideRoot } from "./commands";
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
  const set = (path: string, value: unknown) =>
    store
      .getState()
      .update((d) => setNodeProp(getComponent(d, componentId)!, side, selection, path, value));

  if (!root || nodes.length === 0) return <ComponentInspector component={component} />;
  return <NodeInspector root={root} nodes={nodes} set={set} />;
}
