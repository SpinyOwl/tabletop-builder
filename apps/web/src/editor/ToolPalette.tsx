import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { useI18n } from "../i18n/useI18n";
import { useHotkeyLabels } from "../keymap/useHotkeyLabel";
import { useHotkeys, type HotkeyHandlers } from "../keymap/useHotkeys";
import { Icon } from "../ui/Icon";
import { ToolbarOverflow } from "../ui/ToolbarOverflow";
import { useEditor, type Tool } from "./editorStore";
import {
  INTERACTION_INSERTS,
  STATIC_INSERTS,
  useInsertable,
  type InsertNodes,
  type Insertable,
} from "./insertables";
import { BAR_GROUPS, NAV_TOOLS, type BarItem } from "./tools";

interface Props {
  onPlaceImage(): void;
  onInsert: InsertNodes;
  /** Shows the map tools: the template has a map grid. */
  mapTools: boolean;
}

/** A bar button: picks a canvas tool or inserts a ready-made element. */
interface Entry {
  name: string;
  icon: LucideIcon;
  /** Tooltip: the name and the current shortcut. */
  hint: string;
  tool?: Tool;
  run(): void;
}

/** A captioned group of buttons; `blocked` says why it can't add anything now. */
function ToolGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="tgroup" role="group" aria-label={label}>
      <span className="tgroup-label" aria-hidden="true">
        {label}
      </span>
      <div className="seg">{children}</div>
    </div>
  );
}

function EntryButton({ entry, blocked }: { entry: Entry; blocked?: string | undefined }) {
  const pressed = useEditor((s) => entry.tool !== undefined && s.tool === entry.tool);
  return (
    <button
      type="button"
      className="tool"
      aria-pressed={entry.tool === undefined ? undefined : pressed}
      aria-disabled={blocked ? true : undefined}
      title={blocked ? `${entry.hint}: ${blocked}` : entry.hint}
      aria-label={entry.name}
      onClick={() => !blocked && entry.run()}
    >
      <Icon of={entry.icon} />
      <span className="tb-name">{entry.name}</span>
    </button>
  );
}

/** Each ready-made element's shortcut; interactions let the key go on the back. */
function useInsertHotkeys(insert: (item: Insertable) => void, isOnFace: boolean) {
  const handlers: HotkeyHandlers = {};
  for (const item of STATIC_INSERTS) handlers[item.hotkey] = () => insert(item);
  for (const item of INTERACTION_INSERTS) {
    handlers[item.hotkey] = () => (isOnFace ? insert(item) : false);
  }
  useHotkeys(handlers, { inTextFields: "none" });
}

/** Turns bar items into buttons that pick the tool or insert the element. */
function useEntry(onPlaceImage: () => void, onInsert: InsertNodes): (item: BarItem) => Entry {
  const { t } = useI18n();
  const keyOf = useHotkeyLabels();
  const setTool = useEditor((s) => s.setTool);
  const insert = useInsertable(onInsert);
  useInsertHotkeys(
    insert,
    useEditor((s) => s.side === "face"),
  );
  return (item) => {
    const def = "tool" in item ? item.tool : item.insert;
    const name = "tool" in item ? t(`tool.${item.tool.tool}`) : t(item.insert.label);
    const key = keyOf(def.hotkey);
    const hint = key ? `${name} (${key})` : name;
    if ("insert" in item) return { name, icon: def.icon, hint, run: () => insert(item.insert) };
    const { tool } = item.tool;
    const run = tool === "image" ? onPlaceImage : () => setTool(tool);
    return { name, icon: def.icon, hint, tool, run };
  };
}

/**
 * The canvas tool bar: moving around, then every way to add an element in
 * captioned groups. Groups that don't fit move into «⋯».
 */
export function ToolPalette({ onPlaceImage, onInsert, mapTools }: Props) {
  const { t } = useI18n();
  const isOnFace = useEditor((s) => s.side === "face");
  const entryOf = useEntry(onPlaceImage, onInsert);
  const groups = BAR_GROUPS.filter((g) => mapTools || g.id !== "map");
  return (
    <div className="tools" role="toolbar" aria-label={t("editor.tools")} data-tour="tools">
      <ToolGroup label={t("insert.group.nav")}>
        {NAV_TOOLS.map((tool) => (
          <EntryButton key={tool.tool} entry={entryOf({ tool })} />
        ))}
      </ToolGroup>
      <ToolbarOverflow>
        {groups.map((group) => (
          <ToolGroup key={group.id} label={t(group.label)}>
            {group.items.map((item) => {
              const entry = entryOf(item);
              const blocked = group.id === "parts" && !isOnFace ? t("insert.faceOnly") : undefined;
              return <EntryButton key={entry.name} entry={entry} blocked={blocked} />;
            })}
          </ToolGroup>
        ))}
      </ToolbarOverflow>
    </div>
  );
}
