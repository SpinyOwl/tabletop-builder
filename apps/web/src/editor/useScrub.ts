import type { PointerEvent } from "react";

/** Pixels of pointer travel per step of the value. */
const PX_PER_STEP = 2;

interface ScrubOptions {
  value: number | undefined;
  step: number;
  min?: number | undefined;
  max?: number | undefined;
  onChange(v: number): void;
  onStart(): void;
  onEnd(): void;
}

export function clamp(v: number, min = -Infinity, max = Infinity): number {
  return Math.min(max, Math.max(min, v));
}

/** Value after dragging `dx` pixels from `start`, snapped to the step. */
export function scrubbed(
  start: number,
  dx: number,
  step: number,
  min?: number,
  max?: number,
): number {
  const steps = Math.round(dx / PX_PER_STEP);
  return clamp(Math.round((start + steps * step) / step) * step, min, max);
}

/**
 * Drag a field's label sideways to change its number, as in design tools.
 * The whole drag is one undo step.
 */
export function useScrub({ value, step, min, max, onChange, onStart, onEnd }: ScrubOptions) {
  return {
    onPointerDown(e: PointerEvent<HTMLElement>) {
      if (value === undefined || e.button !== 0) return;
      e.preventDefault();
      const target = e.currentTarget;
      const startX = e.clientX;
      const start = value;
      target.setPointerCapture(e.pointerId);
      onStart();
      const move = (m: globalThis.PointerEvent) =>
        onChange(scrubbed(start, m.clientX - startX, step, min, max));
      const up = () => {
        target.removeEventListener("pointermove", move);
        target.removeEventListener("pointerup", up);
        target.removeEventListener("pointercancel", up);
        onEnd();
      };
      target.addEventListener("pointermove", move);
      target.addEventListener("pointerup", up);
      target.addEventListener("pointercancel", up);
    },
  };
}
