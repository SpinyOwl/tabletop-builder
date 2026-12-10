import { createElement, type ReactNode } from "react";
import type { SvgChild } from "@ttb/render-svg";

const RENAME: Record<string, string> = { class: "className", "xml:space": "xmlSpace" };

function propName(attr: string): string {
  if (RENAME[attr]) return RENAME[attr];
  if (attr.startsWith("data-") || attr.startsWith("aria-")) return attr;
  return attr.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());
}

/** A CSS declaration string as React's style object ("font-size: 2px" → { fontSize: "2px" }). */
function styleObject(css: string): Record<string, string> {
  const style: Record<string, string> = {};
  for (const decl of css.split(";")) {
    const at = decl.indexOf(":");
    if (at < 0) continue;
    const name = decl.slice(0, at).trim();
    const key = name.startsWith("--")
      ? name
      : name.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());
    style[key] = decl.slice(at + 1).trim();
  }
  return style;
}

/** Maps the renderer's element tree to React elements (canvas and previews). */
export function toReact(el: SvgChild, key?: number): ReactNode {
  if (typeof el === "string") return el;
  const props: Record<string, unknown> = { key };
  for (const [k, v] of Object.entries(el.attrs)) {
    if (v === undefined) continue;
    // HTML blocks arrive as engine SVG, which may carry inline styles.
    props[propName(k)] = k === "style" && typeof v === "string" ? styleObject(v) : v;
  }
  return createElement(el.tag, props, ...el.children.map((c, i) => toReact(c, i)));
}
