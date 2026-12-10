import type { Fastener } from "../model/component";

/** Usual hole diameter (mm) per fastener kind; "none" leaves a centre mark only. */
export const FASTENER_HOLES: Record<Fastener["kind"], number> = {
  brad: 3,
  grommet: 5,
  none: 0,
};

/** Hole diameter to cut for a fastener, 0 for none. */
export function fastenerHole(fastener: Fastener): number {
  if (fastener.kind === "none") return 0;
  return fastener.hole ?? FASTENER_HOLES[fastener.kind];
}
