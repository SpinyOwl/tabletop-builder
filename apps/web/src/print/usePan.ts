import { useRef, type PointerEvent } from "react";

/** Drag with the mouse to scroll a zoomed page, like a hand tool; spread onto the scroll area. */
export function usePan() {
  const from = useRef<{ x: number; y: number; left: number; top: number } | null>(null);

  const onPointerDown = (e: PointerEvent<HTMLElement>) => {
    if (e.button !== 0) return;
    const el = e.currentTarget;
    from.current = { x: e.clientX, y: e.clientY, left: el.scrollLeft, top: el.scrollTop };
    el.setPointerCapture?.(e.pointerId);
  };
  const onPointerMove = (e: PointerEvent<HTMLElement>) => {
    const start = from.current;
    if (!start) return;
    e.currentTarget.scrollTo(start.left - (e.clientX - start.x), start.top - (e.clientY - start.y));
  };
  const onPointerUp = () => {
    from.current = null;
  };
  return { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp };
}
