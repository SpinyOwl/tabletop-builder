import type { Project } from "@ttb/core";
import type { ExportSet, FontFile, FontQuery } from "@ttb/export";
import { createTakumiEngine, HtmlBlocks, type HtmlEngine } from "@ttb/render-html";
import { cardContext, renderComponentSvg, type RenderContext } from "@ttb/render-svg";
import { BUILTIN_FAMILIES } from "./builtinFonts";

let shared: HtmlEngine | undefined;

/** The app's HTML engine; Takumi's wasm downloads on the first HTML block. */
export function htmlEngine(): HtmlEngine {
  return (shared ??= createTakumiEngine(() =>
    import("@takumi-rs/wasm/takumi_wasm_bg.wasm?url").then((m) => m.default),
  ));
}

/**
 * Faces HTML blocks may ask for: CSS names fonts freely, so every bundled
 * family and every project font, regular and bold, upright and italic.
 */
export function htmlFontQueries(project: Project): FontQuery[] {
  const families = [...BUILTIN_FAMILIES, ...project.fonts.map((f) => f.family)];
  return families.flatMap((family) =>
    [400, 700].flatMap((weight) => [false, true].map((italic) => ({ family, weight, italic }))),
  );
}

/**
 * Draws the HTML blocks of every card in the sets and returns them, ready
 * for the export's synchronous render (`htmlBlock: blocks.lookup`).
 */
export async function drawHtmlBlocks(
  project: Project,
  sets: readonly ExportSet[],
  base: RenderContext,
  fonts: readonly FontFile[],
  engine: HtmlEngine = htmlEngine(),
): Promise<HtmlBlocks> {
  const blocks = new HtmlBlocks(project, engine);
  const ctx = { ...base, htmlBlock: blocks.lookup };
  for (const card of sets.flatMap((s) => s.cards)) {
    const cardCtx = cardContext(ctx, card.scope);
    renderComponentSvg(card.component, "face", cardCtx);
    if (card.back) renderComponentSvg(card.back.component, card.back.side, cardCtx);
  }
  await engine.addFonts(fonts);
  await blocks.drawPending();
  return blocks;
}
