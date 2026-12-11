import { useI18n } from "../i18n/useI18n";
import { useHotkeyLabel } from "../keymap/useHotkeyLabel";
import { Icon } from "../ui/Icon";
import { useEditor } from "./editorStore";
import { MAP_TOOLS, TOOL_GROUPS, type ToolDef } from "./tools";

interface Props {
  onPlaceImage(): void;
  /** Shows the brush and cell eraser: the component has a map grid. */
  mapTools: boolean;
}

export function ToolPalette({ onPlaceImage, mapTools }: Props) {
  const { t } = useI18n();
  return (
    <div className="tools" role="toolbar" aria-label={t("editor.tools")}>
      {(mapTools ? [...TOOL_GROUPS, MAP_TOOLS] : TOOL_GROUPS).map((group) => (
        <div key={group[0]!.tool} className="seg">
          {group.map((x) => (
            <ToolButton key={x.tool} def={x} onPlaceImage={onPlaceImage} />
          ))}
        </div>
      ))}
    </div>
  );
}

/** A tool's button; its tooltip names the tool's current shortcut. */
function ToolButton({ def, onPlaceImage }: { def: ToolDef; onPlaceImage(): void }) {
  const { t } = useI18n();
  const pressed = useEditor((s) => s.tool === def.tool);
  const setTool = useEditor((s) => s.setTool);
  const name = t(`tool.${def.tool}`);
  const key = useHotkeyLabel(def.hotkey);
  return (
    <button
      type="button"
      className="tool"
      aria-pressed={pressed}
      title={key ? `${name} (${key})` : name}
      aria-label={name}
      onClick={() => (def.tool === "image" ? onPlaceImage() : setTool(def.tool))}
    >
      <Icon of={def.icon} />
    </button>
  );
}
