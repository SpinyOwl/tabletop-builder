/** A box as the engine measures it: size, text runs inside, children. */
export interface MeasuredBox {
  width: number;
  height: number;
  runs?: readonly { x: number; y: number; width: number; height: number }[];
  children?: readonly MeasuredBox[];
}

/**
 * True when any text run reaches past the box that holds it by more than
 * `slack` px. A glyph line box is a little taller than a tight block (e.g. a
 * heading with line-height under its font's), so the slack should be about
 * a fifth of a millimetre in the engine's units.
 */
export function overflows(box: MeasuredBox, slack = 0.5): boolean {
  const runPastBox = (box.runs ?? []).some(
    (r) => r.x + r.width > box.width + slack || r.y + r.height > box.height + slack,
  );
  return runPastBox || (box.children ?? []).some((c) => overflows(c, slack));
}
