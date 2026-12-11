import { Eye, EyeOff } from "lucide-react";
import { MAX_POLYGON_SIDES, MIN_POLYGON_SIDES } from "@ttb/core";
import { useI18n } from "../../i18n/useI18n";
import { useHotkeyLabels } from "../../keymap/useHotkeyLabel";
import { Icon } from "../../ui/Icon";
import { useShapeEditor } from "./shapeStore";
import { SHAPE_TOOLS } from "./toolList";

/** How many sides the polygon tool draws; shown while it is picked. */
function SidesField() {
  const { t } = useI18n();
  const { sides, setSides } = useShapeEditor();
  return (
    <label className="tb-item shape-sides">
      <span className="tb-label">{t("shape.sides")}</span>
      <input
        type="number"
        min={MIN_POLYGON_SIDES}
        max={MAX_POLYGON_SIDES}
        value={sides}
        onChange={(e) => {
          const n = Number(e.target.value);
          if (n >= MIN_POLYGON_SIDES && n <= MAX_POLYGON_SIDES) setSides(n);
        }}
      />
    </label>
  );
}

/** The Shape mode's tools, left in the tab's tool bar. */
export function ShapeToolBar() {
  const { t } = useI18n();
  const { tool, setTool } = useShapeEditor();
  const keyOf = useHotkeyLabels();
  return (
    <div className="tools" role="toolbar" aria-label={t("shape.tools")}>
      <div className="seg">
        {SHAPE_TOOLS.map((x) => {
          const key = keyOf(x.hotkey);
          const tip = t(x.hint ?? x.label);
          return (
            <button
              key={x.tool}
              type="button"
              className="tool"
              aria-pressed={tool === x.tool}
              title={key ? `${tip} (${key})` : tip}
              aria-label={t(x.label)}
              onClick={() => setTool(x.tool)}
            >
              <Icon of={x.icon} />
            </button>
          );
        })}
      </div>
      {tool === "polygon" && <SidesField />}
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
