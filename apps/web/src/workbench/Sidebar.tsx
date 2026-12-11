import type { KeyboardEvent, PointerEvent, ReactNode } from "react";
import { useI18n } from "../i18n/useI18n";
import { useStoredSize, type SizeLimits } from "./useStoredSize";

const LIMITS: SizeLimits = { initial: 260, min: 180, max: 480 };
const KEY_STEP = 16;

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
  const towardsCentre = side === "left" ? 1 : -1;

  const startDrag = (e: PointerEvent<HTMLDivElement>) => {
    const startX = e.clientX;
    const startWidth = width;
    const handle = e.currentTarget;
    handle.setPointerCapture(e.pointerId);
    const move = (ev: globalThis.PointerEvent) =>
      setWidth(startWidth + (ev.clientX - startX) * towardsCentre);
    const stop = () => {
      handle.removeEventListener("pointermove", move);
      handle.removeEventListener("pointerup", stop);
    };
    handle.addEventListener("pointermove", move);
    handle.addEventListener("pointerup", stop);
  };

  const onKey = (e: KeyboardEvent) => {
    const step = { ArrowRight: KEY_STEP, ArrowLeft: -KEY_STEP }[e.key];
    if (step === undefined) return;
    e.preventDefault();
    setWidth(width + step * towardsCentre);
  };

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
        onPointerDown={startDrag}
        onKeyDown={onKey}
      />
    </aside>
  );
}
