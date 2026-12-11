import type { MessageKey } from "../i18n/messages";
import { useI18n } from "../i18n/useI18n";
import { useHotkeyLabels } from "../keymap/useHotkeyLabel";
import { useHotkeys, type HotkeyHandlers } from "../keymap/useHotkeys";
import { Icon } from "../ui/Icon";
import { ToolbarOverflow } from "../ui/ToolbarOverflow";
import { useEditor } from "./editorStore";
import {
  INTERACTION_INSERTS,
  STATIC_INSERTS,
  useInsertable,
  type InsertNodes,
  type Insertable,
} from "./insertables";

interface GroupProps {
  label: MessageKey;
  items: Insertable[];
  /** Why the group can't insert now; unset when it can. */
  blocked?: string;
  onPick(item: Insertable): void;
}

/** Icon buttons, one per element; the tooltip names it, its key and why it is off. */
function InsertGroup({ label, items, blocked, onPick }: GroupProps) {
  const { t } = useI18n();
  const keyOf = useHotkeyLabels();
  return (
    <div className="seg insert-seg" role="group" aria-label={t(label)}>
      {items.map((item) => {
        const name = t(item.label);
        const key = keyOf(item.hotkey);
        const hint = key ? `${name} (${key})` : name;
        return (
          <button
            key={item.label}
            type="button"
            title={blocked ? `${hint}: ${blocked}` : hint}
            aria-label={name}
            aria-disabled={blocked ? true : undefined}
            onClick={() => !blocked && onPick(item)}
            data-closes-menu={blocked ? undefined : true}
          >
            <Icon of={item.icon} />
            <span className="tb-name">{name}</span>
          </button>
        );
      })}
    </div>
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

/**
 * The tool bar's ready-made elements: static ones, then interactions. They
 * move into «⋯» when the bar runs short.
 */
export function InsertTools({ onInsert }: { onInsert: InsertNodes }) {
  const { t } = useI18n();
  const insert = useInsertable(onInsert);
  const isOnFace = useEditor((s) => s.side === "face");
  useInsertHotkeys(insert, isOnFace);
  return (
    <ToolbarOverflow>
      <InsertGroup label="insert.static" items={STATIC_INSERTS} onPick={insert} />
      <InsertGroup
        label="parts.title"
        items={INTERACTION_INSERTS}
        {...(!isOnFace && { blocked: t("insert.faceOnly") })}
        onPick={insert}
      />
    </ToolbarOverflow>
  );
}
