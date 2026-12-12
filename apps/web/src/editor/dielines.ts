/** A straight dieline from the layer's origin, `length` mm to the right (turn it with ∠). */
export const straightLine = (length: number) => `M0 0H${length}`;

// Any length `String(number)` writes, exponent included (1e-7).
const STRAIGHT = /^M0 0H(\d+(?:\.\d+)?(?:e[-+]?\d+)?)$/;

/** Length of a line drawn by `straightLine`; undefined for any other path. */
export function straightLength(d: string): number | undefined {
  const length = STRAIGHT.exec(d)?.[1];
  return length === undefined ? undefined : Number(length);
}
