import { outlinePath, type Component } from "@ttb/core";
import type { Box } from "./geometry";
import { MAT_FILL } from "./Mat";
import type { SideFrame } from "./sides";

const MASK_ID = "ttb-pasteboard-hole";
const MARGIN = 10;

/**
 * The mat drawn over everything outside each side's bleed outline, so art that
 * spills past it (and the corners a round or hex shape cuts away) looks trimmed.
 */
export function Pasteboard({ component, view, frames }: Props) {
  const outline = outlinePath(component, component.bleed);
  const area = {
    x: view.x - MARGIN,
    y: view.y - MARGIN,
    width: view.w + 2 * MARGIN,
    height: view.h + 2 * MARGIN,
  };
  return (
    <>
      <mask id={MASK_ID} maskUnits="userSpaceOnUse" {...area}>
        <rect {...area} fill="#fff" />
        {frames.map((f) => (
          <path
            key={f.side}
            d={outline}
            transform={f.x ? `translate(${f.x} 0)` : undefined}
            fill="#000"
          />
        ))}
      </mask>
      <rect
        className="pasteboard"
        {...area}
        fill={`url(#${MAT_FILL})`}
        mask={`url(#${MASK_ID})`}
        pointerEvents="none"
      />
    </>
  );
}

interface Props {
  component: Component;
  view: Box;
  frames: SideFrame[];
}
