import type { Size } from "@ttb/core";
import { fitCell, toPixels, type PixelSize } from "./pixels";

/** Largest atlas side; WebGL textures and most engines take 8192. */
export const ATLAS_MAX_PX = 8192;

export interface AtlasFrame {
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Atlas {
  columns: number;
  rows: number;
  cell: PixelSize;
  size: PixelSize;
  frames: AtlasFrame[];
}

/** Every card in one near-square grid image, cells at `dpi` shrunk to fit 8192 px. */
export function atlasLayout(names: readonly string[], trim: Size, dpi: number): Atlas {
  const columns = Math.max(1, Math.ceil(Math.sqrt(names.length)));
  const rows = Math.max(1, Math.ceil(names.length / columns));
  const cell = fitCell(toPixels(trim, dpi), columns, rows, ATLAS_MAX_PX);
  const frames = names.map((name, i) => ({
    name,
    x: (i % columns) * cell.width,
    y: Math.floor(i / columns) * cell.height,
    w: cell.width,
    h: cell.height,
  }));
  return {
    columns,
    rows,
    cell,
    size: { width: columns * cell.width, height: rows * cell.height },
    frames,
  };
}

/**
 * The atlas description in the TexturePacker "JSON hash" layout that
 * Screentop, Tabletop Playground importers and game engines read.
 */
export function atlasJson(atlas: Atlas, image: string): string {
  const frames = Object.fromEntries(
    atlas.frames.map(({ name, x, y, w, h }) => [
      name,
      { frame: { x, y, w, h }, rotated: false, trimmed: false, sourceSize: { w, h } },
    ]),
  );
  const meta = { image, size: { w: atlas.size.width, h: atlas.size.height }, scale: "1" };
  return JSON.stringify({ frames, meta }, null, 2);
}
