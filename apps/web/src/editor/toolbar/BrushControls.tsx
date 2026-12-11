import { PaintBucket, Paintbrush, Pipette } from "lucide-react";
import type { GridNode } from "@ttb/core";
import { useI18n } from "../../i18n/useI18n";
import { Icon } from "../../ui/Icon";
import { useEditor, type BrushSize } from "../editorStore";

const MODES = [
  { mode: "paint", icon: Paintbrush, label: "toolbar.paint" },
  { mode: "fill", icon: PaintBucket, label: "toolbar.fill" },
  { mode: "pick", icon: Pipette, label: "toolbar.pick" },
] as const;

const SIZES: readonly BrushSize[] = [1, 2, 3];

/** Cells a brush of `size` covers away from the edges: hex rings of 6, square rings of 8. */
export function footprint(kind: GridNode["kind"], size: BrushSize): number {
  const r = size - 1;
  return kind === "hex" ? 3 * r * (r + 1) + 1 : (2 * r + 1) ** 2;
}

function ModeSwitch() {
  const { t } = useI18n();
  const current = useEditor((s) => s.brushMode);
  const setMode = useEditor((s) => s.setBrushMode);
  return (
    <div className="seg" role="group" aria-label={t("toolbar.mode")}>
      {MODES.map(({ mode, icon, label }) => (
        <button
          key={mode}
          type="button"
          className="tool"
          aria-pressed={current === mode}
          title={t(label)}
          aria-label={t(label)}
          onClick={() => setMode(mode)}
        >
          <Icon of={icon} size={14} />
        </button>
      ))}
    </div>
  );
}

/** Brush sizes named by the cells they cover on the target grid's kind. */
function SizeSwitch({ kind }: { kind: GridNode["kind"] }) {
  const { t } = useI18n();
  const current = useEditor((s) => s.brushSize);
  const setSize = useEditor((s) => s.setBrushSize);
  return (
    <>
      <span className="cb-text">{t("toolbar.size")}</span>
      <div className="seg" role="group" aria-label={t("toolbar.sizeLabel")}>
        {SIZES.map((size) => (
          <button
            key={size}
            type="button"
            aria-pressed={current === size}
            title={t("toolbar.sizeCells", { count: footprint(kind, size) })}
            onClick={() => setSize(size)}
          >
            {footprint(kind, size)}
          </button>
        ))}
      </div>
    </>
  );
}

/** Mode and size of the brush and the cell eraser. */
export function BrushControls({ kind }: { kind: GridNode["kind"] }) {
  return (
    <>
      <span className="cb-sep" />
      <ModeSwitch />
      <SizeSwitch kind={kind} />
    </>
  );
}
