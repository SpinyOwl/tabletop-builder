import { toAxial, type Cell, type GridGeometry } from "./geometry";

/** Coordinates printed in each cell: none, 0101, A1 or axial q,r. */
export type CellLabelFormat = "none" | "colrow" | "a1" | "axial";

/** Spreadsheet-style column letters: 0 → A, 25 → Z, 26 → AA. */
export function columnLetters(index: number): string {
  let n = index + 1;
  let s = "";
  while (n > 0) {
    const r = (n - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

const pad = (n: number, width: number) => String(n).padStart(width, "0");

/**
 * A cell's coordinate as printed on the map: "0304" (column then row, 1-based,
 * wargame style), "C4", or axial "q,r"; empty for "none".
 */
export function cellLabel(g: GridGeometry, cell: Cell, format: CellLabelFormat): string {
  switch (format) {
    case "none":
      return "";
    case "colrow": {
      const width = Math.max(2, String(Math.max(g.cols, g.rows)).length);
      return pad(cell.col + 1, width) + pad(cell.row + 1, width);
    }
    case "a1":
      return `${columnLetters(cell.col)}${cell.row + 1}`;
    case "axial": {
      const { q, r } = toAxial(g, cell);
      return `${q},${r}`;
    }
  }
}
