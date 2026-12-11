import type { KeyboardEvent, PointerEvent } from "react";

const KEY_STEP = 16;

/** Which way the handle moves to make the panel bigger. */
export type GrowDirection = "right" | "left" | "up";

const AXIS = { right: "x", left: "x", up: "y" } as const;
const SIGN = { right: 1, left: -1, up: -1 } as const;
const KEYS = {
  x: { ArrowRight: KEY_STEP, ArrowLeft: -KEY_STEP },
  y: { ArrowDown: KEY_STEP, ArrowUp: -KEY_STEP },
} as const;

/**
 * Drag and arrow-key handlers for a separator that resizes a panel:
 * moving the handle `grow`-wards makes the panel bigger.
 */
export function useResizeHandle(size: number, setSize: (px: number) => void, grow: GrowDirection) {
  const axis = AXIS[grow];
  const sign = SIGN[grow];
  const at = (e: { clientX: number; clientY: number }) => (axis === "x" ? e.clientX : e.clientY);

  const onPointerDown = (e: PointerEvent<HTMLElement>) => {
    const start = at(e);
    const startSize = size;
    const handle = e.currentTarget;
    handle.setPointerCapture(e.pointerId);
    const move = (ev: globalThis.PointerEvent) => setSize(startSize + (at(ev) - start) * sign);
    const stop = () => {
      handle.removeEventListener("pointermove", move);
      handle.removeEventListener("pointerup", stop);
    };
    handle.addEventListener("pointermove", move);
    handle.addEventListener("pointerup", stop);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const step = (KEYS[axis] as Record<string, number>)[e.key];
    if (step === undefined) return;
    e.preventDefault();
    setSize(size + step * sign);
  };

  return { onPointerDown, onKeyDown };
}
