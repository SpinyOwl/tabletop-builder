import type { Size } from "@ttb/core";
import { fitCell, toPixels, type PixelSize } from "./pixels";

/** Tabletop Simulator reads at most 10 × 7 cards per sheet image. */
const TTS_COLUMNS = 10;
const TTS_ROWS = 7;
/** Largest image side TTS loads reliably. */
export const TTS_MAX_PX = 4096;

/** One Custom Deck sheet: cards fill cells in reading order, the last cell is the hidden card. */
export interface TtsSheet {
  columns: number;
  rows: number;
  /** Indices of the cards on this sheet. */
  cards: number[];
  cell: PixelSize;
}

/**
 * Splits `count` cards into Tabletop Simulator Custom Deck sheets of up to
 * 10 × 7 cells, keeping the last cell of each for the hidden card, with
 * cells at `dpi` shrunk so no image side passes 4096 px.
 */
export function ttsSheets(count: number, trim: Size, dpi: number): TtsSheet[] {
  const perSheet = TTS_COLUMNS * TTS_ROWS - 1;
  const full = toPixels(trim, dpi);
  const sheets: TtsSheet[] = [];
  for (let start = 0; start < count; start += perSheet) {
    const n = Math.min(perSheet, count - start);
    const columns = Math.max(2, Math.min(TTS_COLUMNS, n + 1));
    const rows = Math.max(2, Math.ceil((n + 1) / columns));
    const cards = Array.from({ length: n }, (_, k) => start + k);
    sheets.push({ columns, rows, cards, cell: fitCell(full, columns, rows, TTS_MAX_PX) });
  }
  return sheets;
}
