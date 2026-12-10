import { useCallback, useRef, useState, type PointerEvent } from "react";

/** Pixels of sideways drag that turn the card over when released. */
export const FLIP_DRAG = 60;
/** Degrees of turn per pixel dragged. */
const DEG_PER_PX = 0.6;

/** Whether a drag of `dx` pixels, released, turns the card over. */
export function flipsAfterDrag(dx: number): boolean {
  return Math.abs(dx) >= FLIP_DRAG;
}

/** Turn of a card while dragged `dx` pixels from its resting side. */
export function dragAngle(flipped: boolean, dx: number): number {
  const turn = Math.max(-180, Math.min(180, dx * DEG_PER_PX));
  return (flipped ? 180 : 0) + turn;
}

/**
 * A card that turns over: `flip()` (Space, a click), or drag it sideways and
 * let go past `FLIP_DRAG`. `angle` is its rotation around Y in degrees.
 */
export function useCardFlip() {
  const [flipped, setFlipped] = useState(false);
  const [dx, setDx] = useState<number | null>(null);
  const startX = useRef(0);
  const flip = useCallback(() => setFlipped((f) => !f), []);
  const show = useCallback((back: boolean) => setFlipped(back), []);

  const handlers = {
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      if (e.button !== 0) return;
      startX.current = e.clientX;
      setDx(0);
      e.currentTarget.setPointerCapture?.(e.pointerId);
    },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      if (dx !== null) setDx(e.clientX - startX.current);
    },
    onPointerUp: () => {
      if (dx === null) return;
      if (flipsAfterDrag(dx) || Math.abs(dx) < 3) flip();
      setDx(null);
    },
    onPointerCancel: () => setDx(null),
  };
  return {
    flipped,
    flip,
    show,
    dragging: dx !== null,
    angle: dragAngle(flipped, dx ?? 0),
    handlers,
  };
}
