import type { Mm } from "@ttb/core";

export interface GridFit {
  columns: number;
  rows: number;
  perSheet: number;
}

/**
 * How many items of `item` size fit on a `sheet` with uniform `margin` and
 * `gap` between items. Pure function, the base of print imposition.
 */
export function fitGrid(
  sheet: { width: Mm; height: Mm },
  item: { width: Mm; height: Mm },
  margin: Mm,
  gap: Mm,
): GridFit {
  const count = (avail: Mm, size: Mm) =>
    size <= 0 || avail < size ? 0 : Math.floor((avail + gap) / (size + gap));
  const columns = count(sheet.width - 2 * margin, item.width);
  const rows = count(sheet.height - 2 * margin, item.height);
  return { columns, rows, perSheet: columns * rows };
}
