import { useRef, type KeyboardEvent } from "react";
import type { Terrain } from "@ttb/core";
import { useI18n } from "../../i18n/useI18n";
import { useDismiss } from "../../ui/useDismiss";
import { TerrainFields } from "../grid/TerrainFields";

interface Props {
  terrain: Terrain;
  onClose(): void;
}

/** Keeps Esc from also reaching the editor, where it would leave the map tool. */
function holdEscape(e: KeyboardEvent) {
  if (e.key === "Escape") e.preventDefault();
}

/** Edits the brush terrain right above the canvas bar; Esc or a click outside closes it. */
export function TerrainPopover({ terrain, onClose }: Props) {
  const { t } = useI18n();
  const root = useRef<HTMLDivElement>(null);
  useDismiss(root, true, onClose);
  return (
    <div
      ref={root}
      className="terrain-pop"
      role="dialog"
      aria-label={t("terrain.popover")}
      onKeyDown={holdEscape}
    >
      <b>{t("terrain.popover")}</b>
      <TerrainFields terrain={terrain} onRemoved={onClose} />
      <button type="button" className="btn small" onClick={onClose}>
        {t("terrain.done")}
      </button>
    </div>
  );
}
