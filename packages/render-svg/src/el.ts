/** A framework-free SVG element tree: serialised to a string for export, mapped to React on canvas. */
export type Attr = string | number | undefined;
export interface SvgEl {
  tag: string;
  attrs: Record<string, Attr>;
  children: SvgChild[];
}
export type SvgChild = SvgEl | string;

export function h(
  tag: string,
  attrs: Record<string, Attr> = {},
  ...children: (SvgChild | null | undefined | false)[]
): SvgEl {
  return { tag, attrs, children: children.filter((c): c is SvgChild => !!c || c === "") };
}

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

/** Rounds to 0.001 mm (1 µm): enough for print, keeps output short. */
export function num(v: number): string {
  const r = Math.round(v * 1000) / 1000;
  return Object.is(r, -0) ? "0" : String(r);
}

export function toSvgString(el: SvgChild): string {
  if (typeof el === "string") return escapeXml(el);
  let attrs = "";
  for (const [k, v] of Object.entries(el.attrs)) {
    if (v === undefined) continue;
    attrs += ` ${k}="${escapeXml(typeof v === "number" ? num(v) : v)}"`;
  }
  if (el.children.length === 0) return `<${el.tag}${attrs}/>`;
  return `<${el.tag}${attrs}>${el.children.map(toSvgString).join("")}</${el.tag}>`;
}
