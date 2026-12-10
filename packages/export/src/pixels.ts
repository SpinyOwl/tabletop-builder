import type { Size } from "@ttb/core";

export const MM_PER_INCH = 25.4;

export interface PixelSize {
  width: number;
  height: number;
}

/** A size in mm as whole pixels at `dpi`. */
export function toPixels(size: Size, dpi: number): PixelSize {
  const px = (mm: number) => Math.max(1, Math.round((mm / MM_PER_INCH) * dpi));
  return { width: px(size.width), height: px(size.height) };
}

/** Cell size for a `columns` × `rows` grid of `cell` that fits inside `max` pixels per side. */
export function fitCell(cell: PixelSize, columns: number, rows: number, max: number): PixelSize {
  const scale = Math.min(1, max / (cell.width * columns), max / (cell.height * rows));
  return {
    width: Math.max(1, Math.floor(cell.width * scale)),
    height: Math.max(1, Math.floor(cell.height * scale)),
  };
}
