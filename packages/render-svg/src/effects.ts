import type { Effect } from "@ttb/core";
import { h, type SvgEl } from "./el";

function primitive(e: Effect): SvgEl {
  switch (e.type) {
    case "shadow":
      return h("feDropShadow", {
        dx: e.dx,
        dy: e.dy,
        stdDeviation: e.blur / 2,
        "flood-color": e.color,
      });
    case "glow":
      return h("feDropShadow", { dx: 0, dy: 0, stdDeviation: e.blur / 2, "flood-color": e.color });
    case "blur":
      return h("feGaussianBlur", { stdDeviation: e.radius / 2 });
  }
}

/** One <filter> holding all of a node's effects in order. */
export function effectFilter(id: string, effects: Effect[]): SvgEl {
  const region = { x: "-50%", y: "-50%", width: "200%", height: "200%" };
  return h(
    "filter",
    { id, ...region, "color-interpolation-filters": "sRGB" },
    ...effects.map(primitive),
  );
}
