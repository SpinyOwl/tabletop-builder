/** All document geometry is stored in millimetres. */
export type Mm = number;

export const MM_PER_INCH = 25.4;
export const PT_PER_INCH = 72;

/** Millimetres to PDF points (1/72 inch). */
export function mmToPt(mm: Mm): number {
  return (mm / MM_PER_INCH) * PT_PER_INCH;
}

/** PDF points to millimetres. */
export function ptToMm(pt: number): Mm {
  return (pt / PT_PER_INCH) * MM_PER_INCH;
}

/** Millimetres to pixels at a given DPI (300 by default, the print standard). */
export function mmToPx(mm: Mm, dpi = 300): number {
  return (mm / MM_PER_INCH) * dpi;
}

/** Pixels at a given DPI to millimetres. */
export function pxToMm(px: number, dpi = 300): Mm {
  return (px / dpi) * MM_PER_INCH;
}

/** Effective DPI of an image of `px` pixels printed across `mm` millimetres. */
export function effectiveDpi(px: number, mm: Mm): number {
  return mm > 0 ? (px / mm) * MM_PER_INCH : 0;
}
