import type { Mm } from "@ttb/core";

const ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

export function escapeXml(text: string): string {
  return text.replace(/[&<>"']/g, (c) => ESCAPES[c] ?? c);
}

/**
 * Wraps SVG content in a root element whose user units are millimetres,
 * so the same markup renders on screen and prints at true size.
 */
export function svgDocument(width: Mm, height: Mm, content: string): string {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}mm" height="${height}mm" ` +
    `viewBox="0 0 ${width} ${height}">${content}</svg>`
  );
}
