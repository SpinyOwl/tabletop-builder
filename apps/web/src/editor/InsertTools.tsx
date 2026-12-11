import type { MessageKey } from "../i18n/messages";
import { useI18n } from "../i18n/useI18n";
import { useHotkeyHint } from "../keymap/useHotkeyLabel";
import { useHotkeys, type HotkeyHandlers } from "../keymap/useHotkeys";
import { Icon } from "../ui/Icon";
import { ToolbarOverflow } from "../ui/ToolbarOverflow";
import {
  INTERACTION_INSERTS,
  STATIC_INSERTS,
  useFaceSide,
  useInsertable,
  type InsertNodes,
  type Insertable,
} from "./insertables";

interface GroupProps {
  label: MessageKey;
  items: Insertable[];
  /** Why the group can't insert now; unset when it can. */
  blocked?: string | undefined;
  onPick(item: Insertable): void;
}

/** A ready-made element's button; the tooltip names it, its key and why it is off. */
function InsertButton({
  item,
  blocked,
  onPick,
}: Omit<GroupProps, "label" | "items"> & { item: Insertable }) {
  const { t } = useI18n();
  const name = t(item.label);
  const hint = useHotkeyHint(name, item.hotkey);
  return (
    <button
      type="button"
      title={blocked ? `${hint}: ${blocked}` : hint}
      aria-label={name}
      aria-disabled={blocked ? true : undefined}
      onClick={() => !blocked && onPick(item)}
    >
      <Icon of={item.icon} />
      <span className="tb-name">{name}</span>
    </button>
  );
}

function InsertGroup(props: GroupProps) {
  const { t } = useI18n();
  return (
    <div className="seg insert-seg" role="group" aria-label={t(props.label)}>
      {props.items.map((item) => (
        <InsertButton key={item.label} item={item} blocked={props.blocked} onPick={props.onPick} />
      ))}
    </div>
  );
}

/** Each ready-made element's shortcut; interactions let the key go on the back. */
function useInsertHotkeys(insert: (item: Insertable) => void, onFace: boolean) {
  const handlers: HotkeyHandlers = {};
  for (const item of STATIC_INSERTS) handlers[item.hotkey] = () => insert(item);
  for (const item of INTERACTION_INSERTS) {
    handlers[item.hotkey] = () => (onFace ? insert(item) : false);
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
  const onFace = useFaceSide();
  useInsertHotkeys(insert, onFace);
  return (
    <ToolbarOverflow>
      <InsertGroup label="insert.static" items={STATIC_INSERTS} onPick={insert} />
      <InsertGroup
        label="parts.title"
        items={INTERACTION_INSERTS}
        blocked={onFace ? undefined : t("insert.faceOnly")}
        onPick={insert}
      />
    </ToolbarOverflow>
  );
}
