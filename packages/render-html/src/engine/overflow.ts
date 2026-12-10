/** A box as the engine measures it: size, text runs inside, children. */
export interface MeasuredBox {
  width: number;
  height: number;
  runs?: readonly { x: number; y: number; width: number; height: number }[];
  children?: readonly MeasuredBox[];
}

/** Rounding slack in px. */
const EPSILON = 0.5;

/** True when any text run reaches past the box that holds it. */
export function overflows(box: MeasuredBox): boolean {
  const runPastBox = (box.runs ?? []).some(
    (r) => r.x + r.width > box.width + EPSILON || r.y + r.height > box.height + EPSILON,
  );
  return runPastBox || (box.children ?? []).some(overflows);
}
