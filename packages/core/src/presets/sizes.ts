import type { Mm } from "../units";

export interface SizePreset {
  id: string;
  label: string;
  width: Mm;
  height: Mm;
}

/** Standard card sizes, portrait. */
export const CARD_SIZES: readonly SizePreset[] = [
  { id: "poker", label: "Poker", width: 63, height: 88 },
  { id: "bridge", label: "Bridge", width: 56, height: 87 },
  { id: "tarot", label: "Tarot", width: 70, height: 120 },
  { id: "mini-euro", label: "Mini Euro", width: 44, height: 68 },
  { id: "mini-us", label: "Mini US", width: 41, height: 63 },
  { id: "square", label: "Square", width: 70, height: 70 },
];

/** Paper sizes for print sheets, portrait. */
export const PAPER_SIZES: readonly SizePreset[] = [
  { id: "a4", label: "A4", width: 210, height: 297 },
  { id: "a3", label: "A3", width: 297, height: 420 },
  { id: "letter", label: "US Letter", width: 215.9, height: 279.4 },
  { id: "legal", label: "US Legal", width: 215.9, height: 355.6 },
];

export function findPreset(list: readonly SizePreset[], id: string): SizePreset | undefined {
  return list.find((p) => p.id === id);
}
