import { useEffect, useState } from "react";
import type { Box } from "./placement";

/** How long a step waits for its element before it is skipped. */
export const TARGET_TIMEOUT_MS = 3000;
/** How long a step waits before it asks to show a hidden element. */
const REVEAL_AFTER_MS = 200;

export type TargetState =
  | { status: "none" }
  | { status: "waiting" }
  | { status: "missing" }
  | { status: "found"; box: Box };

/** The marked element, if it is shown: a closed panel keeps its content in the page, hidden. */
function findTarget(mark: string): HTMLElement | null {
  const element = document.querySelector<HTMLElement>(`[data-tour="${mark}"]`);
  return element && (element.checkVisibility?.() ?? true) ? element : null;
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
export function useTargetBox(
  mark: string | undefined,
  key: string,
  reveal?: () => void,
): TargetState {
  const [tracked, setTracked] = useState<{ key: string; state: TargetState } | null>(null);

  useEffect(() => {
    if (!mark) return;
    const startedAt = performance.now();
    let frame = 0;
    let scrolled = false;
    let revealed = false;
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
      } else if (reveal && !revealed && performance.now() - startedAt > REVEAL_AFTER_MS) {
        revealed = true;
        reveal();
      } else if (performance.now() - startedAt > TARGET_TIMEOUT_MS) {
        setTracked({ key, state: { status: "missing" } });
        return;
      }
      frame = requestAnimationFrame(track);
    };
    frame = requestAnimationFrame(track);
    return () => cancelAnimationFrame(frame);
    // `reveal` runs at most once per step; a new function for the same step changes nothing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mark, key]);

  if (!mark) return { status: "none" };
  return tracked?.key === key ? tracked.state : { status: "waiting" };
}
