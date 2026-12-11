import { useI18n } from "../i18n/useI18n";
import { Icon } from "../ui/Icon";
import { useEditor } from "./editorStore";
import { MAP_TOOLS, TOOL_GROUPS } from "./tools";

interface Props {
  onPlaceImage(): void;
  /** Shows the brush and cell eraser: the component has a map grid. */
  mapTools: boolean;
}

export function ToolPalette({ onPlaceImage, mapTools }: Props) {
  const { t } = useI18n();
  const tool = useEditor((s) => s.tool);
  const setTool = useEditor((s) => s.setTool);
  return (
    <div className="tools" role="toolbar" aria-label={t("editor.tools")}>
      {(mapTools ? [...TOOL_GROUPS, MAP_TOOLS] : TOOL_GROUPS).map((group) => (
        <div key={group[0]!.tool} className="seg">
          {group.map((x) => (
            <button
              key={x.tool}
              type="button"
              className="tool"
              aria-pressed={tool === x.tool}
              title={`${t(`tool.${x.tool}`)} (${x.key.toUpperCase()})`}
              aria-label={t(`tool.${x.tool}`)}
              onClick={() => (x.tool === "image" ? onPlaceImage() : setTool(x.tool))}
            >
              <Icon of={x.icon} />
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}
