import {
  keywordLabel,
  parseRichText,
  type RichText,
  type RunStyle,
  type TextNode,
} from "@ttb/core";
import type { FontSpec, RenderContext } from "./context";

/** A positioned piece of a laid-out text box. */
export type LaidItem =
  | {
      kind: "text";
      x: number;
      y: number;
      w: number;
      text: string;
      style: RunStyle;
      keyword?: boolean;
    }
  | { kind: "icon"; x: number; y: number; w: number; code: string };

export interface TextLayout {
  size: number;
  lines: LaidItem[][];
  /** Content does not fit the box even at the minimum size. */
  overflow: boolean;
  height: number;
}

export type Atom =
  | { kind: "word"; text: string; style: RunStyle; keyword?: boolean }
  | { kind: "space"; style: RunStyle }
  | { kind: "icon"; code: string }
  | { kind: "break" };

const ICON_SCALE = 1.0;
const MIN_SIZE = 1;

/** Expands fields (once) and keywords into styled atoms. */
export function atomize(runs: RichText, ctx: RenderContext, depth = 0): Atom[] {
  const atoms: Atom[] = [];
  const pushText = (text: string, style: RunStyle, keyword?: boolean) => {
    for (const part of text.split(/(\s+)/)) {
      if (!part) continue;
      if (/^\s+$/.test(part)) {
        // Newlines inside plain text break lines too.
        const breaks = part.split("\n").length - 1;
        if (breaks) for (let i = 0; i < breaks; i++) atoms.push({ kind: "break" });
        else atoms.push({ kind: "space", style });
      } else
        atoms.push(
          keyword
            ? { kind: "word", text: part, style, keyword }
            : { kind: "word", text: part, style },
        );
    }
  };
  const pushKeyword = (name: string) => {
    const keyword = ctx.keywords.get(name);
    const text = keyword ? keywordLabel(keyword, ctx.locale) : name;
    pushText(text, keyword?.style ?? { bold: true }, true);
  };
  /** Field values may hold markup (":fire:", "**2**"), parsed one level deep. */
  const pushValue = (value: string | undefined, placeholder: string) => {
    if (value === undefined) pushText(placeholder, {});
    else if (depth < 1) atoms.push(...atomize(parseRichText(value), ctx, depth + 1));
    else pushText(value, {});
  };
  for (const run of runs) {
    switch (run.t) {
      case "text":
        pushText(run.text, run.style ?? {});
        break;
      case "break":
        atoms.push({ kind: "break" });
        break;
      case "icon":
        atoms.push({ kind: "icon", code: run.code });
        break;
      case "keyword":
        pushKeyword(run.name);
        break;
      case "field":
        pushValue(ctx.resolveField(run.name), `{{${run.name}}}`);
        break;
      case "translation":
        pushValue(ctx.translate(run.key), `{{t:${run.key}}}`);
        break;
    }
  }
  return atoms;
}

export function fontOf(node: TextNode, size: number, style: RunStyle): FontSpec {
  return {
    family: node.textStyle.font,
    size,
    weight: style.bold ? Math.max(700, node.textStyle.weight) : node.textStyle.weight,
    italic: !!style.italic,
  };
}

function layoutAt(node: TextNode, atoms: Atom[], size: number, ctx: RenderContext): TextLayout {
  const maxW = node.box.w;
  const lineH = size * node.textStyle.lineHeight;
  const spacing = node.textStyle.letterSpacing;
  const lines: LaidItem[][] = [[]];
  let x = 0;
  let overflow = false;
  let pendingSpace = 0;

  const measure = (text: string, style: RunStyle) =>
    ctx.measure(text, fontOf(node, size, style)) + spacing * text.length;

  for (const atom of atoms) {
    const line = lines[lines.length - 1]!;
    if (atom.kind === "break") {
      lines.push([]);
      x = 0;
      pendingSpace = 0;
      continue;
    }
    if (atom.kind === "space") {
      if (line.length) pendingSpace += measure(" ", atom.style);
      continue;
    }
    const w = atom.kind === "icon" ? size * ICON_SCALE : measure(atom.text, atom.style);
    if (line.length && x + pendingSpace + w > maxW + 1e-6) {
      lines.push([]);
      x = 0;
      pendingSpace = 0;
    }
    if (w > maxW + 1e-6) overflow = true;
    x += lines[lines.length - 1]!.length ? pendingSpace : 0;
    pendingSpace = 0;
    const item: LaidItem =
      atom.kind === "icon"
        ? { kind: "icon", x, y: 0, w, code: atom.code }
        : atom.keyword
          ? { kind: "text", x, y: 0, w, text: atom.text, style: atom.style, keyword: true }
          : { kind: "text", x, y: 0, w, text: atom.text, style: atom.style };
    lines[lines.length - 1]!.push(item);
    x += w;
  }

  const height = lines.length * lineH;
  if (height > node.box.h + 1e-6) overflow = true;

  // Alignment.
  const top =
    node.textStyle.valign === "middle"
      ? (node.box.h - height) / 2
      : node.textStyle.valign === "bottom"
        ? node.box.h - height
        : 0;
  lines.forEach((line, i) => {
    const last = line[line.length - 1];
    const width = last ? last.x + last.w : 0;
    const shift =
      node.textStyle.align === "center"
        ? (maxW - width) / 2
        : node.textStyle.align === "end"
          ? maxW - width
          : 0;
    const extra =
      node.textStyle.align === "justify" && i < lines.length - 1 && line.length > 1
        ? (maxW - width) / (line.length - 1)
        : 0;
    // Baseline at ~80% of the em box, centred in the line.
    const baseline = top + i * lineH + (lineH - size) / 2 + size * 0.8;
    line.forEach((item, j) => {
      item.x += shift + extra * j;
      item.y = baseline;
    });
  });

  return { size, lines, overflow, height };
}

/**
 * Lays out rich text inside the node's box. With fit "shrink" the font size
 * steps down until the text fits (auto-fit).
 */
export function layoutText(node: TextNode, ctx: RenderContext): TextLayout {
  const atoms = atomize(node.content, ctx);
  let size = node.textStyle.size;
  let layout = layoutAt(node, atoms, size, ctx);
  if (node.box.fit !== "shrink") return layout;
  for (let i = 0; i < 40 && layout.overflow && size > MIN_SIZE; i++) {
    size = Math.max(MIN_SIZE, size * 0.94);
    layout = layoutAt(node, atoms, size, ctx);
  }
  return layout;
}
