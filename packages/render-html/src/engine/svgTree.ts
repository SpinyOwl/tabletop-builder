import { isTag, type ChildNode } from "domhandler";
import { parseDocument } from "htmlparser2";
import { h, type Attr, type SvgEl } from "@ttb/render-svg";

const LOCAL_REF = /^#(.+)$/;
const URL_REF = /url\(#([^)]+)\)/g;

function prefixAttr(name: string, value: string, prefix: string): string {
  if (name === "id") return prefix + value;
  if (name === "href" || name === "xlink:href") return value.replace(LOCAL_REF, `#${prefix}$1`);
  return value.replace(URL_REF, `url(#${prefix}$1)`);
}

function toEl(node: ChildNode, prefix: string): SvgEl | string | undefined {
  if (node.type === "text") return node.data.trim() ? node.data : undefined;
  if (!isTag(node)) return undefined;
  const attrs: Record<string, Attr> = {};
  for (const [name, value] of Object.entries(node.attribs)) {
    attrs[name] = prefixAttr(name, value, prefix);
  }
  const children = node.children.map((c) => toEl(c, prefix));
  return h(node.name, attrs, ...children);
}

/**
 * The children of an engine's <svg> document as one group, with ids made
 * unique by `prefix` and the pixel drawing scaled by `scale` (px → mm).
 */
export function svgToGroup(svg: string, prefix: string, scale: number): SvgEl {
  const doc = parseDocument(svg, { xmlMode: true });
  const root = doc.children.find(isTag);
  const children = root ? root.children.map((c) => toEl(c, prefix)) : [];
  return h("g", { transform: `scale(${scale})` }, ...children);
}
