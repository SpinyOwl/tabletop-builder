import { Eye, EyeOff, Hand, SplinePointer, type LucideIcon } from "lucide-react";
import { useI18n } from "../../i18n/useI18n";
import type { MessageKey } from "../../i18n/messages";
import { Icon } from "../../ui/Icon";
import { useShapeEditor, type ShapeTool } from "./shapeStore";

const TOOLS: { tool: ShapeTool; icon: LucideIcon; label: MessageKey }[] = [
  { tool: "points", icon: SplinePointer, label: "shape.tool.points" },
  { tool: "hand", icon: Hand, label: "shape.tool.hand" },
];

/** The Shape mode's tools, left in the tab's tool bar. */
export function ShapeToolBar() {
  const { t } = useI18n();
  const { tool, setTool } = useShapeEditor();
  return (
    <div className="tools" role="toolbar" aria-label={t("shape.tools")}>
      <div className="seg">
        {TOOLS.map((x) => (
          <button
            key={x.tool}
            type="button"
            className="tool"
            aria-pressed={tool === x.tool}
            title={t(x.label)}
            aria-label={t(x.label)}
            onClick={() => setTool(x.tool)}
          >
            <Icon of={x.icon} />
          </button>
        ))}
      </div>
    </div>
  );
}

/** Shows or hides the template's face under the outline. */
export function UnderlayToggle() {
  const { t } = useI18n();
  const { underlay, setUnderlay } = useShapeEditor();
  return (
    <button
      type="button"
      className="tool"
      aria-pressed={underlay}
      title={t("shape.underlay")}
      aria-label={t("shape.underlay")}
      onClick={() => setUnderlay(!underlay)}
    >
      <Icon of={underlay ? Eye : EyeOff} />
    </button>
  );
}
