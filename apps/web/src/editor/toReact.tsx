import { createElement, type ReactNode } from "react";
import type { SvgChild } from "@ttb/render-svg";

const RENAME: Record<string, string> = { class: "className", "xml:space": "xmlSpace" };

function propName(attr: string): string {
  if (RENAME[attr]) return RENAME[attr];
  if (attr.startsWith("data-") || attr.startsWith("aria-")) return attr;
  return attr.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());
}

/** Maps the renderer's element tree to React elements (canvas and previews). */
export function toReact(el: SvgChild, key?: number): ReactNode {
  if (typeof el === "string") return el;
  const props: Record<string, unknown> = { key };
  for (const [k, v] of Object.entries(el.attrs)) if (v !== undefined) props[propName(k)] = v;
  return createElement(el.tag, props, ...el.children.map((c, i) => toReact(c, i)));
}
