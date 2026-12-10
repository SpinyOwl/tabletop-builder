import type { Component } from "@ttb/core";
import type { Side, SideView } from "../editorStore";

/** Space between the face and the back drawn side by side, in mm. */
const SIDE_GAP = 12;

/** A side of the component on the canvas, `x` mm right of the face's origin. */
export interface SideFrame {
  side: Side;
  x: number;
}

/** Sides the canvas draws in a view; "both" shows the back right of the face once it exists. */
export function sideFrames(c: Component, view: SideView): SideFrame[] {
  if (view === "face") return [{ side: "face", x: 0 }];
  if (view === "back") return [{ side: "back", x: 0 }];
  const face: SideFrame = { side: "face", x: 0 };
  return c.back ? [face, { side: "back", x: c.width + 2 * c.bleed + SIDE_GAP }] : [face];
}

/** Trim width from the left edge of the first side to the right edge of the last. */
export function framesSpan(c: Component, frames: SideFrame[]): number {
  return (frames.at(-1)?.x ?? 0) + c.width;
}

/** The side whose card (with bleed) contains the point. */
export function frameAt(c: Component, frames: SideFrame[], p: { x: number; y: number }) {
  const b = c.bleed;
  return frames.find(
    (f) => p.x >= f.x - b && p.x <= f.x + c.width + b && p.y >= -b && p.y <= c.height + b,
  );
}
