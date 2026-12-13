export * from "./el";
export * from "./context";
export * from "./projectMaps";
export * from "./text";
export * from "./shapes";
export * from "./render";
export * from "./card";
export * from "./issues";
export * from "./mechanics";
export * from "./plies";

import { num } from "./el";

/**
 * Wraps SVG content in a root element whose user units are millimetres,
 * so the same markup renders on screen and prints at true size.
 */
export function svgDocument(width: number, height: number, content: string): string {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${num(width)}mm" height="${num(height)}mm" ` +
    `viewBox="0 0 ${num(width)} ${num(height)}">${content}</svg>`
  );
}
