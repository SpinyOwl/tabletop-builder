import { Ban } from "lucide-react";
import type { HotkeyId } from "../../keymap/catalog";
import { useHotkeyLabels } from "../../keymap/useHotkeyLabel";
import { Icon } from "../../ui/Icon";
import { useEditor } from "../editorStore";

interface Props {
  /** Terrain id, or OFF. */
  value: string;
  label: string;
  fill?: string | undefined;
  /** Cells of the shown grid holding this value; left out where counts aren't shown. */
  count?: number | undefined;
  /** The brush paints with this value. */
  active: boolean;
  /** Opens the terrain's editor on a double click. */
  onEdit?: (() => void) | undefined;
  /** The shortcut that picks this value, shown as a key cap. */
  hotkey?: HotkeyId | undefined;
}

/** One terrain of the palette: a click makes it the brush. */
export function TerrainSwatch({ value, label, fill, count, active, onEdit, hotkey }: Props) {
  const setBrush = useEditor((s) => s.setBrush);
  const keyOf = useHotkeyLabels();
  const key = hotkey && keyOf(hotkey);
  const name = key ? `${label} (${key})` : label;
  return (
    <button
      type="button"
      className="terrain-swatch"
      aria-pressed={active}
      title={count === undefined ? name : `${name}: ${count}`}
      onClick={() => setBrush(value)}
      onDoubleClick={onEdit}
    >
      {key && <kbd aria-hidden="true">{key}</kbd>}
      {fill ? <i style={{ background: fill }} /> : <Icon of={Ban} size={12} />}
      <span>{label}</span>
      {count !== undefined && <small>{count}</small>}
    </button>
  );
}
