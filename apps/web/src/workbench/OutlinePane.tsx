import type { CSSProperties } from "react";
import { useI18n } from "../i18n/useI18n";
import { useResizeHandle } from "./useResizeHandle";
import { useStoredSize, type SizeLimits } from "./useStoredSize";

const LIMITS: SizeLimits = { initial: 260, min: 96, max: 900 };

/**
 * The structure of the open tab (a component's layers and parts) under the
 * project tree. It stays in place on every tab, as an IDE's outline does:
 * a tab only fills it, and with nothing to fill it says so.
 */
export function OutlinePane({ slotRef }: { slotRef(el: HTMLElement | null): void }) {
  const { t } = useI18n();
  const [height, setHeight] = useStoredSize("outline.height", LIMITS);
  const handle = useResizeHandle(height, setHeight, "up");
  return (
    <section
      className="wb-outline-pane"
      style={{ "--outline-height": `${height}px` } as CSSProperties}
      aria-label={t("workbench.structure")}
    >
      <div
        className="wb-resize-h"
        role="separator"
        aria-orientation="horizontal"
        aria-label={t("workbench.resizeStructure")}
        aria-valuenow={height}
        aria-valuemin={LIMITS.min}
        aria-valuemax={LIMITS.max}
        tabIndex={0}
        onPointerDown={handle.onPointerDown}
        onKeyDown={handle.onKeyDown}
      />
      <div className="wb-outline-empty">
        <div className="layers-head">
          <h2 className="label">{t("workbench.structure")}</h2>
        </div>
        <p className="wb-empty-note">{t("workbench.noStructure")}</p>
      </div>
      <div className="wb-slot wb-outline" ref={slotRef} data-tour="outline" />
    </section>
  );
}
