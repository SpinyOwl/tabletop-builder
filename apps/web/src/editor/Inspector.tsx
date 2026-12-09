import { useStore } from "zustand";
import { useProjectStore } from "../state/context";
import { getComponent } from "./commands";
import { ComponentInspector } from "./inspector/ComponentInspector";

export function Inspector({ componentId }: { componentId: string }) {
  const project = useStore(useProjectStore(), (s) => s.project)!;
  return <ComponentInspector component={getComponent(project, componentId)!} />;
}
