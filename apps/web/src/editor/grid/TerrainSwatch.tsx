import { Ban } from "lucide-react";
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
}

/** One terrain of the palette: a click makes it the brush. */
export function TerrainSwatch({ value, label, fill, count, active, onEdit }: Props) {
  const setBrush = useEditor((s) => s.setBrush);
  return (
    <button
      type="button"
      className="terrain-swatch"
      aria-pressed={active}
      title={count === undefined ? label : `${label}: ${count}`}
      onClick={() => setBrush(value)}
      onDoubleClick={onEdit}
    >
      {fill ? <i style={{ background: fill }} /> : <Icon of={Ban} size={12} />}
      <span>{label}</span>
      {count !== undefined && <small>{count}</small>}
    </button>
  );
}
