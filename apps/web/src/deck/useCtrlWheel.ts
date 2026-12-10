import { useEffect, type RefObject } from "react";

/**
 * Ctrl + wheel over the element calls `onStep` with +1 (wheel up) or -1,
 * instead of zooming the page.
 */
export function useCtrlWheel(ref: RefObject<HTMLElement | null>, onStep: (dir: 1 | -1) => void) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey || e.deltaY === 0) return;
      e.preventDefault();
      onStep(e.deltaY < 0 ? 1 : -1);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [ref, onStep]);
}
