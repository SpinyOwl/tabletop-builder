/** Where a tile sits on screen: its top and horizontal centre. */
export interface TileSpot {
  top: number;
  center: number;
}

export type GridStep = "left" | "right" | "up" | "down" | "first" | "last";

/** The closest of `spots` to `x` by horizontal centre. */
function nearest(spots: TileSpot[], indexes: number[], x: number): number {
  return indexes.reduce((best, i) =>
    Math.abs(spots[i]!.center - x) < Math.abs(spots[best]!.center - x) ? i : best,
  );
}

/**
 * The tile a key moves to from tile `at` in a wrapping grid laid out in
 * reading order: left/right step through the order, up/down go to the
 * nearest tile of the row above or below (rows may differ across groups).
 */
export function stepInGrid(spots: TileSpot[], at: number, step: GridStep): number {
  const last = spots.length - 1;
  if (step === "first") return 0;
  if (step === "last") return last;
  if (step === "left") return Math.max(0, at - 1);
  if (step === "right") return Math.min(last, at + 1);
  const here = spots[at]!;
  const below = step === "down";
  const others = [...spots.keys()].filter((i) =>
    below ? spots[i]!.top > here.top : spots[i]!.top < here.top,
  );
  if (others.length === 0) return at;
  const rowTop = (below ? Math.min : Math.max)(...others.map((i) => spots[i]!.top));
  const row = others.filter((i) => spots[i]!.top === rowTop);
  return nearest(spots, row, here.center);
}

const KEYS: Record<string, GridStep> = {
  ArrowLeft: "left",
  ArrowRight: "right",
  ArrowUp: "up",
  ArrowDown: "down",
  Home: "first",
  End: "last",
};

export function gridStepOf(key: string): GridStep | undefined {
  return KEYS[key];
}
