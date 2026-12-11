import type { TourSide } from "./types";

export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface Size {
  width: number;
  height: number;
}

/** Below this window width the popover docks at the bottom. */
export const NARROW_WIDTH = 900;
const GAP = 14;
const MARGIN = 12;

export type Placement = { kind: "docked" } | { kind: "floating"; left: number; top: number };

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), Math.max(min, max));
}

function preferred(side: TourSide, target: Box, popover: Size) {
  const centreX = target.left + target.width / 2 - popover.width / 2;
  const centreY = target.top + target.height / 2 - popover.height / 2;
  switch (side) {
    case "top":
      return { left: centreX, top: target.top - popover.height - GAP };
    case "bottom":
      return { left: centreX, top: target.top + target.height + GAP };
    case "left":
      return { left: target.left - popover.width - GAP, top: centreY };
    case "right":
      return { left: target.left + target.width + GAP, top: centreY };
    case "inside":
      return {
        left: target.left + MARGIN * 2,
        top: target.top + target.height - popover.height - MARGIN * 2,
      };
  }
}

const OPPOSITE: Record<TourSide, TourSide> = {
  top: "bottom",
  bottom: "top",
  left: "right",
  right: "left",
  inside: "inside",
};

function fits(spot: { left: number; top: number }, popover: Size, viewport: Size) {
  return (
    spot.left >= MARGIN &&
    spot.top >= MARGIN &&
    spot.left + popover.width <= viewport.width - MARGIN &&
    spot.top + popover.height <= viewport.height - MARGIN
  );
}

/**
 * Where the popover goes: on the wanted side of the target, else the opposite
 * one, always inside the window; centred with no target; docked when narrow.
 */
export function placePopover(
  target: Box | null,
  side: TourSide,
  popover: Size,
  viewport: Size,
): Placement {
  if (viewport.width < NARROW_WIDTH) return { kind: "docked" };
  const spot = target
    ? ([preferred(side, target, popover), preferred(OPPOSITE[side], target, popover)].find((s) =>
        fits(s, popover, viewport),
      ) ?? preferred(side, target, popover))
    : {
        left: (viewport.width - popover.width) / 2,
        top: (viewport.height - popover.height) / 2,
      };
  return {
    kind: "floating",
    left: clamp(spot.left, MARGIN, viewport.width - popover.width - MARGIN),
    top: clamp(spot.top, MARGIN, viewport.height - popover.height - MARGIN),
  };
}
