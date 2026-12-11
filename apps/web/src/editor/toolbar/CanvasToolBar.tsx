import type { ReactNode } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import type { Component, Project } from "@ttb/core";
import { useI18n } from "../../i18n/useI18n";
import { Icon } from "../../ui/Icon";
import { useStoredFlag } from "../../workbench/useStoredFlag";
import type { Pt } from "../canvas/geometry";
import { isMapTool } from "../canvas/paint";
import { sideRoot } from "../commands";
import { useEditor } from "../editorStore";
import { hasGrid } from "../grid/brush";
import { useSelectedJoint } from "../parts/useJointEdit";
import { selectedTrack } from "../track/trackPath";
import { MapBar } from "./MapBar";
import { MotionBar } from "./MotionBar";
import { TrackBar } from "./TrackBar";

interface Props {
  component: Component;
  cursor: Pt | null;
  /** Where edits of the selected layer go, as in the inspector. */
  update(recipe: (draft: Project) => void): void;
}

/** What the bar holds for the current tool and selection, or nothing. */
function useBarContent({ component, cursor, update }: Props): ReactNode {
  const { tool, side, selection } = useEditor();
  const track = selectedTrack(sideRoot(component, side), selection);
  const motion = useSelectedJoint(component);
  if (isMapTool(tool) && hasGrid(component))
    return <MapBar component={component} cursor={cursor} />;
  if (tool === "select" && track)
    return <TrackBar node={track} component={component} update={update} />;
  if (motion) return <MotionBar component={component} {...motion} />;
  return null;
}

/**
 * Floating bar at the bottom of the canvas with the options of the active
 * tool or the selected special layer, so they stay next to the pointer.
 */
export function CanvasToolBar(props: Props) {
  const { t } = useI18n();
  const [open, , toggle] = useStoredFlag("toolbar.open", true);
  const content = useBarContent(props);
  if (!content) return null;
  return (
    <div className="canvas-bar" role="toolbar" aria-label={t("toolbar.label")}>
      <button
        type="button"
        className="icon-btn"
        aria-expanded={open}
        title={t(open ? "toolbar.collapse" : "toolbar.expand")}
        aria-label={t(open ? "toolbar.collapse" : "toolbar.expand")}
        onClick={toggle}
      >
        <Icon of={open ? ChevronDown : ChevronUp} size={14} />
      </button>
      {open && content}
    </div>
  );
}
