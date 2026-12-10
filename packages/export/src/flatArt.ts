import { walk, type Component, type GroupNode, type Node, type Size } from "@ttb/core";
import { h, renderComponentSvg, type RenderContext, type SvgEl } from "@ttb/render-svg";

/** Image (data: URL) of an SVG drawn at `size` mm; supplied by the platform. */
export type Rasterizer = (svg: SvgEl, size: Size) => Promise<string>;

/** Consecutive top-level layers drawn the same way. */
export interface LayerRun {
  raster: boolean;
  ids: string[];
}

function hasEffects(node: Node): boolean {
  let found = false;
  walk(node, (n) => {
    if (n.effects.length) found = true;
  });
  return found;
}

/**
 * Splits a side's top-level layers, in paint order, into runs: a layer whose
 * subtree has effects (or every layer, when `allRaster`) is baked to pixels,
 * the rest stays vector. Neighbouring layers of one kind share a run.
 */
export function layerRuns(root: GroupNode, allRaster: boolean): LayerRun[] {
  const runs: LayerRun[] = [];
  for (const layer of root.children) {
    const raster = allRaster || hasEffects(layer);
    const last = runs.at(-1);
    if (last?.raster === raster) last.ids.push(layer.id);
    else runs.push({ raster, ids: [layer.id] });
  }
  return runs;
}

/**
 * The component with only `ids` drawn on `side`. Other layers stay in the
 * tree, hidden, so masks and text paths that point at them still resolve.
 */
function onlyLayers(component: Component, side: "face" | "back", ids: string[]): Component {
  const root = component[side]!;
  const keep = new Set(ids);
  const children = root.children.map((c) => (keep.has(c.id) ? c : { ...c, visible: false }));
  return { ...component, [side]: { ...root, children } };
}

function bleedBox(component: Component) {
  const b = component.bleed;
  return { x: -b, y: -b, width: component.width + 2 * b, height: component.height + 2 * b };
}

async function runArt(
  component: Component,
  side: "face" | "back",
  ctx: RenderContext,
  run: LayerRun,
  rasterize: Rasterizer,
): Promise<SvgEl[]> {
  const svg = renderComponentSvg(onlyLayers(component, side, run.ids), side, ctx);
  if (!run.raster) return svg.children.filter((c): c is SvgEl => typeof c !== "string");
  const box = bleedBox(component);
  const href = await rasterize(svg, box);
  return [h("image", { ...box, href, preserveAspectRatio: "none" })];
}

/**
 * A card side as SVG without filters, for outputs that can't draw them
 * (svg2pdf): layers with effects, or the whole side in black-and-white,
 * become images; everything else stays vector.
 */
export async function flatCardArt(
  component: Component,
  side: "face" | "back",
  ctx: RenderContext,
  rasterize: Rasterizer,
): Promise<SvgEl> {
  const root = component[side];
  const runs = root ? layerRuns(root, ctx.variant === "bw") : [];
  if (!runs.some((r) => r.raster)) return renderComponentSvg(component, side, ctx);
  const parts = await Promise.all(
    runs.map((run, k) =>
      runArt(component, side, { ...ctx, idPrefix: `${ctx.idPrefix}r${k}_` }, run, rasterize),
    ),
  );
  return h("svg", {}, ...parts.flat());
}
