import { useEffect, useLayoutEffect, useState, type RefObject } from "react";
import { MAX_ZOOM, MIN_ZOOM, useEditor } from "../editorStore";

/** Tracks the pixel size of an element. */
export function useElementSize(ref: RefObject<HTMLElement | null>) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      if (e) setSize({ w: e.contentRect.width, h: e.contentRect.height });
    });
    ro.observe(el);
    setSize({ w: el.clientWidth, h: el.clientHeight });
    return () => ro.disconnect();
  }, [ref]);
  return size;
}

function isTyping(target: EventTarget | null): boolean {
  return target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement;
}

/** True while the space bar is held outside text fields (temporary hand tool). */
export function useSpaceHeld(): boolean {
  const [held, setHeld] = useState(false);
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code === "Space" && !isTyping(e.target)) setHeld(true);
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === "Space") setHeld(false);
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, []);
  return held;
}

const WHEEL_ZOOM_SPEED = 0.002;

/** Wheel: ctrl/cmd zooms at the cursor, otherwise pans. Non-passive to stop page zoom. */
export function useWheelNavigation(ref: RefObject<SVGSVGElement | null>, active: boolean) {
  useEffect(() => {
    const el = ref.current;
    if (!el || !active) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const { zoom, pan, setView } = useEditor.getState();
      if (!(e.ctrlKey || e.metaKey)) {
        setView(zoom, { x: pan.x + e.deltaX / zoom, y: pan.y + e.deltaY / zoom });
        return;
      }
      const rect = el.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      const next = Math.min(
        MAX_ZOOM,
        Math.max(MIN_ZOOM, zoom * Math.exp(-e.deltaY * WHEEL_ZOOM_SPEED)),
      );
      setView(next, { x: pan.x + sx / zoom - sx / next, y: pan.y + sy / zoom - sy / next });
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [ref, active]);
}
