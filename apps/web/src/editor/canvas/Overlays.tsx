import type { Component } from "@ttb/core";
import { HANDLES, handlePoint, type Box } from "./geometry";

const HANDLE_PX = 8;

/** Bleed, trim and safe-area outlines; `px` is one screen pixel in mm. */
export function Guides({ component, px }: { component: Component; px: number }) {
  const { bleed: b, width: W, height: H, safe } = component;
  return (
    <g className="guides" pointerEvents="none" strokeWidth={px}>
      <rect
        className="bleed"
        x={-b}
        y={-b}
        width={W + 2 * b}
        height={H + 2 * b}
        strokeDasharray={`${4 * px} ${3 * px}`}
      />
      <rect className="trim" width={W} height={H} rx={component.radius} />
      <rect
        className="safe"
        x={safe}
        y={safe}
        width={Math.max(0, W - 2 * safe)}
        height={Math.max(0, H - 2 * safe)}
        strokeDasharray={`${px} ${3 * px}`}
      />
    </g>
  );
}

interface SelectionProps {
  boxes: { id: string; b: Box }[];
  handles: Box | undefined;
  marquee: Box | null;
  px: number;
}

export function SelectionLayer({ boxes, handles, marquee, px }: SelectionProps) {
  const half = (HANDLE_PX / 2) * px;
  return (
    <g className="selection" strokeWidth={px * 1.5}>
      {boxes.map(({ id, b }) => (
        <rect key={id} x={b.x} y={b.y} width={b.w} height={b.h} pointerEvents="none" />
      ))}
      {handles &&
        HANDLES.map((hd) => {
          const at = handlePoint(handles, hd);
          return (
            <rect
              key={hd}
              className={`handle h-${hd}`}
              data-handle={hd}
              x={at.x - half}
              y={at.y - half}
              width={HANDLE_PX * px}
              height={HANDLE_PX * px}
            />
          );
        })}
      {marquee && (
        <rect
          className="marquee"
          x={marquee.x}
          y={marquee.y}
          width={marquee.w}
          height={marquee.h}
          pointerEvents="none"
        />
      )}
    </g>
  );
}
