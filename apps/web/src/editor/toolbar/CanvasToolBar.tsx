import type { ReactNode } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import type { Component } from "@ttb/core";
import { useI18n } from "../../i18n/useI18n";
import { Icon } from "../../ui/Icon";
import { useStoredFlag } from "../../workbench/useStoredFlag";
import type { Pt } from "../canvas/geometry";
import { isMapTool } from "../canvas/paint";
import { useEditor } from "../editorStore";
import { hasGrid } from "../grid/brush";
import { MapBar } from "./MapBar";

interface Props {
  component: Component;
  cursor: Pt | null;
}

/** What the bar holds for the current tool and selection, or nothing. */
function useBarContent({ component, cursor }: Props): ReactNode {
  const tool = useEditor((s) => s.tool);
  if (isMapTool(tool) && hasGrid(component))
    return <MapBar component={component} cursor={cursor} />;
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
