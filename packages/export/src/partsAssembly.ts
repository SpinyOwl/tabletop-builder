import {
  fastenerHole,
  holesByPiece,
  outlinePath,
  partBounds,
  plyStack,
  windowNodes,
  type CardScope,
  type Template,
  type Joint,
  type Rect,
} from "@ttb/core";
import {
  cardContext,
  h,
  num,
  renderTemplateSvg,
  type FontSpec,
  type MechanicsMode,
  type RenderContext,
  type SvgEl,
} from "@ttb/render-svg";
import { partsAssemblyText, type PartsAssemblyText } from "./partsAssemblyText";
import type { ExtraPageInput } from "./extraPages";
import { partTemplate } from "./parts";
import type { ExportCard } from "./plan";

const MARGIN = 15;
const GAP = 8;
/** Tallest a base is drawn; larger ones are scaled down. */
const ART_HEIGHT = 70;
const TITLE_SIZE = 7;
const BODY_SIZE = 3.6;
const LINE = BODY_SIZE * 1.45;
/** Room above a card's drawing for its name. */
const HEADER = BODY_SIZE * 1.2 + GAP;
const INK = "#1b1b1f";
const LEADER = "#0057b8";

const font = (size: number): FontSpec => ({
  family: "Noto Sans",
  size,
  weight: 400,
  italic: false,
});

/** Text at a baseline as curves (no fonts needed in the PDF), or as <text> if no font covers it. */
function textEl(ctx: RenderContext, text: string, x: number, y: number, size: number): SvgEl {
  const d = ctx.outline?.(text, font(size), 0);
  const at = `translate(${num(x)} ${num(y)})`;
  if (d !== undefined) return h("path", { d, transform: at, fill: INK });
  return h(
    "text",
    { transform: at, "font-family": "Noto Sans", "font-size": size, fill: INK },
    text,
  );
}

/** Greedy word wrap at `width` mm. */
function wrap(ctx: RenderContext, text: string, size: number, width: number): string[] {
  const lines: string[] = [];
  for (const word of text.split(/\s+/)) {
    const last = lines.at(-1);
    if (last !== undefined && ctx.measure(`${last} ${word}`, font(size)) <= width)
      lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines;
}

interface PartItem {
  template: Template;
  mode: MechanicsMode;
  box: Rect;
  joint?: Joint | undefined;
}

/** A card with separate parts: its base and every part at the part's own size. */
interface Block {
  card: ExportCard;
  parts: PartItem[];
}

function blocksOf(cards: readonly ExportCard[]): Block[] {
  const seen = new Set<string>();
  return cards.flatMap((card): Block[] => {
    const { template } = card;
    const isPrinted = card.mechanics?.kind === "base" || card.piece !== undefined;
    if (!isPrinted || card.mechanics?.kind === "part" || seen.has(template.id)) return [];
    seen.add(template.id);
    const parts = template.parts.flatMap((part): PartItem[] => {
      const box = part.separate ? partBounds(template.face, part) : undefined;
      if (!box) return [];
      const joint = template.joints.find((j) => j.part === part.id);
      const mode = { kind: "part" as const, part: part.id };
      return [{ template: partTemplate(template, part, box), mode, box, joint }];
    });
    return parts.length || template.plies.length ? [{ card, parts }] : [];
  });
}

/** The stacking step of a layered card: its layers bottom first, with material and thickness. */
function layerStep(template: Template, t: PartsAssemblyText): string[] {
  const stack = plyStack(template);
  if (!stack.length) return [];
  const list = stack.map(({ ply }, i) =>
    t.layer(i + 1, ply.name, t.materials[ply.material], ply.thickness),
  );
  return [t.layers(list.join(", "))];
}

function partName(template: Template, joint: Joint): string {
  return template.parts.find((p) => p.id === joint.part)?.name ?? "";
}

/** Whether the card has windows to cut: holes, or "subtract" masks. */
function hasWindows(template: Template): boolean {
  return holesByPiece(template).size > 0 || windowNodes(template.face).length > 0;
}

/** Numbered steps for one card in the sheet's language. */
function steps(block: Block, t: PartsAssemblyText): string[] {
  const { template } = block.card;
  const joints = block.parts.flatMap((p) => p.joint ?? []);
  const holes = joints.some((j) => j.type === "rotate" && fastenerHole(j.fastener) > 0);
  const moves = joints.map((j) =>
    j.type === "rotate"
      ? t.turn(partName(template, j), j.fastener.kind)
      : t.slide(partName(template, j)),
  );
  const list = [
    t.cutOut,
    ...layerStep(template, t),
    ...(hasWindows(template) ? [t.windows] : []),
    ...(holes ? [t.holes] : []),
    ...moves,
    t.check,
  ];
  return list.map((s, i) => `${i + 1}. ${s}`);
}

function art(
  template: Template,
  mechanics: MechanicsMode,
  card: ExportCard,
  ctx: RenderContext,
  prefix: string,
) {
  const own = cardContext({ ...ctx, idPrefix: prefix }, card.scope);
  return renderTemplateSvg(template, "face", { ...own, mechanics }).children;
}

/** Where a part goes on the base: its pivot, or the middle of its box for a slider. */
function target(item: PartItem): { x: number; y: number } {
  const j = item.joint;
  if (j?.type === "rotate") return j.pivot;
  return { x: item.box.x + item.box.w / 2, y: item.box.y + item.box.h / 2 };
}

/** Base, parts to its right with dashed leaders to where they go, and the steps below. */
function drawBlock(
  block: Block,
  ctx: RenderContext,
  t: PartsAssemblyText,
  width: number,
  prefix: string,
) {
  const { card } = block;
  const base = card.template;
  const s = Math.min(1, ART_HEIGHT / base.height);
  const clip = `${prefix}trim`;
  const children: SvgEl[] = [
    h("defs", {}, h("clipPath", { id: clip }, h("path", { d: outlinePath(base) }))),
    h(
      "g",
      { transform: `scale(${num(s)})` },
      h(
        "g",
        { "clip-path": `url(#${clip})` },
        ...art(base, { kind: "base" }, card, ctx, `${prefix}b_`),
      ),
    ),
  ];
  let y = 0;
  const left = base.width * s + GAP;
  block.parts.forEach((item, i) => {
    const { w, h: ph } = item.box;
    children.push(
      h(
        "g",
        { transform: `translate(${num(left)} ${num(y)}) scale(${num(s)})` },
        ...art(item.template, item.mode, card, ctx, `${prefix}p${i}_`),
      ),
    );
    const to = target(item);
    children.push(
      h("path", {
        d: `M${num(left + (w * s) / 2)} ${num(y + (ph * s) / 2)}L${num(to.x * s)} ${num(to.y * s)}`,
        stroke: LEADER,
        "stroke-width": 0.3,
        "stroke-dasharray": "1.5 1",
        fill: "none",
      }),
      h("circle", { cx: num(to.x * s), cy: num(to.y * s), r: 0.8, fill: LEADER }),
    );
    y += ph * s + GAP / 2;
  });
  const artHeight = Math.max(base.height * s, y);
  const lines = steps(block, t).flatMap((step) => wrap(ctx, step, BODY_SIZE, width));
  const title = textEl(ctx, base.name, 0, HEADER - GAP / 2, BODY_SIZE * 1.2);
  const text = lines.map((line, i) =>
    textEl(ctx, line, 0, HEADER + artHeight + GAP + (i + 1) * LINE, BODY_SIZE),
  );
  const drawing = h("g", { transform: `translate(0 ${num(HEADER)})` }, ...children);
  return {
    children: [title, drawing, ...text],
    height: HEADER + artHeight + GAP + lines.length * LINE + LINE,
  };
}

/** Fasteners for every printed card, by kind and hole size. */
function fastenerLines(cards: readonly ExportCard[], t: PartsAssemblyText): string[] {
  const counts = new Map<string, { kind: "brad" | "grommet"; hole: number; n: number }>();
  // The layer pieces of one card share its scope: count its fasteners once.
  const counted = new Set<CardScope>();
  for (const card of cards) {
    if (card.mechanics?.kind !== "base" || counted.has(card.scope)) continue;
    counted.add(card.scope);
    const separate = new Set(card.template.parts.filter((p) => p.separate).map((p) => p.id));
    for (const j of card.template.joints) {
      if (j.type !== "rotate" || j.fastener.kind === "none" || !separate.has(j.part)) continue;
      const hole = fastenerHole(j.fastener);
      const key = `${j.fastener.kind}:${hole}`;
      const entry = counts.get(key) ?? { kind: j.fastener.kind, hole, n: 0 };
      entry.n += 1;
      counts.set(key, entry);
    }
  }
  return [...counts.values()].map((c) => t.fasteners[c.kind](c.n, c.hole));
}

function page(paper: { width: number; height: number }, body: SvgEl[]): SvgEl {
  const { width, height } = paper;
  return h(
    "svg",
    {
      xmlns: "http://www.w3.org/2000/svg",
      width: `${num(width)}mm`,
      height: `${num(height)}mm`,
      viewBox: `0 0 ${num(width)} ${num(height)}`,
    },
    h("rect", { x: 0, y: 0, width, height, fill: "#fff" }),
    ...body,
  );
}

/**
 * The assembly sheet at the end of the PDF: for every card design with
 * separate parts, its base and parts with dashed lines to where each part
 * goes and numbered steps, then how many fasteners the whole print needs.
 * Nothing when no card has separate parts.
 */
export function partsAssemblyPages({ cards, locale, paper, ctx }: ExtraPageInput): SvgEl[] {
  const blocks = blocksOf(cards);
  if (!blocks.length) return [];
  const t = partsAssemblyText(locale);
  const width = paper.width - 2 * MARGIN;
  const top = MARGIN + TITLE_SIZE + GAP;
  const pages: SvgEl[][] = [];
  let y = Infinity;
  const place = (children: SvgEl[], height: number) => {
    if (y + height > paper.height - MARGIN && y > top) {
      pages.push([textEl(ctx, t.title, MARGIN, MARGIN + TITLE_SIZE, TITLE_SIZE)]);
      y = top;
    }
    pages.at(-1)!.push(h("g", { transform: `translate(${num(MARGIN)} ${num(y)})` }, ...children));
    y += height + GAP;
  };
  blocks.forEach((block, i) => {
    const drawn = drawBlock(block, ctx, t, width, `${ctx.idPrefix}asm${i}_`);
    place(drawn.children, drawn.height);
  });
  const need = fastenerLines(cards, t);
  if (need.length) {
    const lines = [t.need, ...need.map((l) => `• ${l}`)];
    place(
      lines.map((line, i) => textEl(ctx, line, 0, (i + 1) * LINE, BODY_SIZE)),
      (lines.length + 1) * LINE,
    );
  }
  return pages.map((body) => page(paper, body));
}
