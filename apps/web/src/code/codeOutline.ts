/** One entry of a code tab's structure: where it starts in the source. */
export interface OutlineEntry {
  label: string;
  depth: number;
  start: number;
  end: number;
}

const VOID = new Set([
  "area",
  "base",
  "br",
  "col",
  "embed",
  "hr",
  "img",
  "input",
  "link",
  "meta",
  "source",
  "track",
  "wbr",
]);
const TAG =
  /<!--[\s\S]*?-->|<\/([a-zA-Z][\w-]*)\s*>|<([a-zA-Z][\w-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>/g;
const ID = /\sid\s*=\s*["']([^"']+)["']/;
const CLASS = /\sclass\s*=\s*["']([^"']+)["']/;

function elementLabel(tag: string, attrs: string): string {
  const id = ID.exec(attrs)?.[1];
  if (id) return `${tag}#${id}`;
  const classes = CLASS.exec(attrs)?.[1]?.trim().split(/\s+/);
  return classes?.[0] ? `${tag}.${classes.join(".")}` : tag;
}

/** The elements of an HTML source as a tree of opening tags, in order. */
export function markupOutline(html: string): OutlineEntry[] {
  const entries: OutlineEntry[] = [];
  const open: string[] = [];
  for (const m of html.matchAll(TAG)) {
    const [whole, closing, tag, attrs = ""] = m;
    if (closing) {
      const at = open.lastIndexOf(closing.toLowerCase());
      if (at >= 0) open.length = at;
    } else if (tag) {
      const name = tag.toLowerCase();
      entries.push({
        label: elementLabel(name, attrs),
        depth: open.length,
        start: m.index,
        end: m.index + whole.length,
      });
      if (!VOID.has(name) && !attrs.trimEnd().endsWith("/")) open.push(name);
    }
  }
  return entries;
}

const COMMENT = /\/\*[\s\S]*?\*\//g;

/** The rules of a stylesheet (selectors and @-blocks), nested by braces. */
export function stylesheetOutline(css: string): OutlineEntry[] {
  // Blank comments out keeping their length, so offsets still match the source.
  const source = css.replace(COMMENT, (c) => " ".repeat(c.length));
  const entries: OutlineEntry[] = [];
  let depth = 0;
  let from = 0;
  for (let i = 0; i < source.length; i++) {
    const ch = source[i];
    if (ch === "{") {
      const head = source.slice(from, i);
      const label = head.trim().replace(/\s+/g, " ");
      const start = from + head.length - head.trimStart().length;
      if (label) entries.push({ label, depth, start, end: start + head.trim().length });
      depth++;
      from = i + 1;
    } else if (ch === "}") {
      depth = Math.max(0, depth - 1);
      from = i + 1;
    } else if (ch === ";") {
      from = i + 1;
    }
  }
  return entries;
}
