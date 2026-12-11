import { useEffect, useState } from "react";
import type { Box } from "./placement";

/** How long a step waits for its element before it is skipped. */
export const TARGET_TIMEOUT_MS = 3000;

export type TargetState =
  | { status: "none" }
  | { status: "waiting" }
  | { status: "missing" }
  | { status: "found"; box: Box };

function findTarget(mark: string): HTMLElement | null {
  return document.querySelector<HTMLElement>(`[data-tour="${mark}"]`);
}

function boxOf(element: HTMLElement): Box {
  const r = element.getBoundingClientRect();
  return { left: r.left, top: r.top, width: r.width, height: r.height };
}

function sameBox(a: Box, b: Box) {
  return a.left === b.left && a.top === b.top && a.width === b.width && a.height === b.height;
}

/**
 * The box of the `[data-tour=mark]` element, followed every frame (panels
 * resize, pages scroll); "missing" when it doesn't show up in time.
 */
export function useTargetBox(mark: string | undefined, key: string): TargetState {
  const [tracked, setTracked] = useState<{ key: string; state: TargetState } | null>(null);

  useEffect(() => {
    if (!mark) return;
    const startedAt = performance.now();
    let frame = 0;
    let scrolled = false;
    const track = () => {
      const element = findTarget(mark);
      if (element) {
        if (!scrolled) {
          element.scrollIntoView?.({ block: "nearest", inline: "nearest" });
          scrolled = true;
        }
        const box = boxOf(element);
        setTracked((was) =>
          was?.key === key && was.state.status === "found" && sameBox(was.state.box, box)
            ? was
            : { key, state: { status: "found", box } },
        );
      } else if (performance.now() - startedAt > TARGET_TIMEOUT_MS) {
        setTracked({ key, state: { status: "missing" } });
        return;
      }
      frame = requestAnimationFrame(track);
    };
    frame = requestAnimationFrame(track);
    return () => cancelAnimationFrame(frame);
  }, [mark, key]);

  if (!mark) return { status: "none" };
  return tracked?.key === key ? tracked.state : { status: "waiting" };
}
