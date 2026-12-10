import {
  toPixels,
  type OutputFile,
  type PixelSize,
  type Rasterizer,
  type WrittenFile,
} from "@ttb/export";
import { toSvgString, type SvgEl } from "@ttb/render-svg";

/**
 * Draws SVG onto a canvas through the browser's own renderer, so filters
 * look as they do in the editor. Images inside must be data: URLs: an SVG
 * loaded as an image can't fetch anything.
 */
async function drawSvg(svg: SvgEl, px: PixelSize): Promise<HTMLCanvasElement> {
  const markup = toSvgString({ ...svg, attrs: { ...svg.attrs, ...px } });
  const image = new Image();
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = px.width;
  canvas.height = px.height;
  canvas.getContext("2d")!.drawImage(image, 0, 0, px.width, px.height);
  return canvas;
}

export function canvasRasterizer(dpi: number): Rasterizer {
  return async (svg, size) => (await drawSvg(svg, toPixels(size, dpi))).toDataURL("image/png");
}

async function pngBytes(svg: SvgEl, px: PixelSize): Promise<Uint8Array> {
  const canvas = await drawSvg(svg, px);
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/png"));
  if (!blob) throw new Error(`PNG of ${px.width}×${px.height} px failed`);
  return new Uint8Array(await blob.arrayBuffer());
}

/** Draws image files to PNG and encodes text files, one at a time to spare memory. */
export async function writeFiles(files: readonly OutputFile[]): Promise<WrittenFile[]> {
  const written: WrittenFile[] = [];
  for (const file of files) {
    const bytes =
      "text" in file ? new TextEncoder().encode(file.text) : await pngBytes(file.svg, file.px);
    written.push({ path: file.path, bytes });
  }
  return written;
}
