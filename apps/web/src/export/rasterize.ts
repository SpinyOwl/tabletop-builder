import { toPixels, type Rasterizer } from "@ttb/export";
import { toSvgString } from "@ttb/render-svg";

/**
 * Draws SVG to PNG through the browser's own renderer, so filters look as
 * they do in the editor. Images inside must be data: URLs: an SVG loaded
 * as an image can't fetch anything.
 */
export function canvasRasterizer(dpi: number): Rasterizer {
  return async (svg, size) => {
    const px = toPixels(size, dpi);
    const markup = toSvgString({ ...svg, attrs: { ...svg.attrs, ...px } });
    const image = new Image();
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = px.width;
    canvas.height = px.height;
    canvas.getContext("2d")!.drawImage(image, 0, 0, px.width, px.height);
    return canvas.toDataURL("image/png");
  };
}
