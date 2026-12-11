/**
 * How many leading items fit into `room` px when each has its width and
 * items are `gap` px apart; once some don't fit, a "more" button of `more`
 * px takes the place of the rest.
 */
export function fittingCount(widths: readonly number[], room: number, gap: number, more: number) {
  const total = (n: number) => widths.slice(0, n).reduce((sum, w) => sum + w, 0) + gap * n;
  if (total(widths.length) - gap <= room) return widths.length;
  let n = widths.length - 1;
  while (n > 0 && total(n) + more > room) n--;
  return n;
}
