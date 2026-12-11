import type { ReactNode } from "react";
import { useI18n } from "../i18n/useI18n";
import { useResizeHandle } from "./useResizeHandle";
import { useStoredSize, type SizeLimits } from "./useStoredSize";

const LIMITS: SizeLimits = { initial: 260, min: 180, max: 480 };

interface Props {
  /** Remembers the width under this name. */
  id: string;
  side: "left" | "right";
  label: string;
  /** Slides over the view instead of taking room beside it. */
  drawer?: boolean;
  /** Hidden but kept in the page, so that slots inside keep their content. */
  closed?: boolean;
  children: ReactNode;
}

/** A side panel whose inner edge can be dragged or moved with arrow keys. */
export function Sidebar({ id, side, label, drawer, closed, children }: Props) {
  const { t } = useI18n();
  const [width, setWidth] = useStoredSize(`sidebar.${id}`, LIMITS);
  const handle = useResizeHandle(width, setWidth, side === "left" ? "right" : "left");

  return (
    <aside
      className={["wb-side", side, drawer && "drawer", closed && "closed"]
        .filter(Boolean)
        .join(" ")}
      style={{ width }}
      aria-label={label}
      data-tour={id}
    >
      <div className="wb-side-body">{children}</div>
      <div
        className="wb-resize"
        role="separator"
        aria-orientation="vertical"
        aria-label={t("workbench.resize")}
        aria-valuenow={width}
        aria-valuemin={LIMITS.min}
        aria-valuemax={LIMITS.max}
        tabIndex={0}
        onPointerDown={handle.onPointerDown}
        onKeyDown={handle.onKeyDown}
      />
    </aside>
  );
}
