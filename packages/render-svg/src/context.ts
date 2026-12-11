import type { Binding, HtmlNode, Keyword, Table, Terrain } from "@ttb/core";
import type { SvgEl } from "./el";
import type { MechanicsMode } from "./mechanics";

/** Width of a string in mm for a font at `size` mm. */
export type TextMeasurer = (text: string, font: FontSpec) => number;

export interface FontSpec {
  family: string;
  size: number;
  weight: number;
  italic: boolean;
}

/** Fallback measurer for Node and tests: average glyph widths of a sans font. */
export const approximateMeasure: TextMeasurer = (text, font) => {
  let w = 0;
  for (const ch of text) {
    if (ch === " ") w += 0.28;
    else if (/[il.,:;'!|]/.test(ch)) w += 0.28;
    else if (/[mwMW]/.test(ch)) w += 0.85;
    else if (/[A-ZА-Я0-9]/.test(ch)) w += 0.65;
    else w += 0.53;
  }
  return w * font.size * (font.weight >= 600 ? 1.06 : 1);
};

/**
 * Outline of a run of text as an SVG path in mm, origin at the baseline
 * start; undefined when no font file covers it (the text stays <text>).
 */
export type TextOutliner = (
  text: string,
  font: FontSpec,
  letterSpacing: number,
) => string | undefined;

export type RenderTarget = "editor" | "print" | "digital";

export interface RenderContext {
  target: RenderTarget;
  variant: "full" | "lowInk" | "bw";
  /** Value of {{name}} for the current card; undefined keeps the placeholder. */
  resolveField(name: string): string | undefined;
  /**
   * Value of a bound node property (lookup, expression, condition) for the
   * current card. Absent: only text templates are filled, through resolveField.
   */
  evaluate?: ((binding: Binding) => string | undefined) | undefined;
  /** Phrase for {{t:key}} in the render language; undefined keeps the placeholder. */
  translate(key: string): string | undefined;
  /** URL (data:, blob:, http:) of an asset by id. */
  assetHref(id: string): string | undefined;
  /** Icon code → asset id. */
  icons: ReadonlyMap<string, string>;
  /** Keyword by its name in any language (see projectMaps). */
  keywords: ReadonlyMap<string, Keyword>;
  /** Language of the card being drawn: keywords show their name in it. */
  locale?: string | undefined;
  /** Terrain id → terrain, for map grids. */
  terrains: ReadonlyMap<string, Terrain>;
  /** Table id → table, for grids whose cells live in a table. */
  tables: ReadonlyMap<string, Table>;
  measure: TextMeasurer;
  /** Exports draw text as curves so files need no fonts; absent in the editor. */
  outline?: TextOutliner | undefined;
  /** Prefix for <defs> ids so several cards can share one document. */
  idPrefix: string;
  /**
   * Drawing of an html node for this card, made beforehand by the HTML
   * engine (async); undefined while it is not drawn yet.
   */
  htmlBlock?: ((node: HtmlNode, ctx: RenderContext) => SvgEl | undefined) | undefined;
  /** How moving parts show on the face; absent = assembled at rest. */
  mechanics?: MechanicsMode | undefined;
}

export function createContext(partial: Partial<RenderContext> = {}): RenderContext {
  return {
    target: "editor",
    variant: "full",
    resolveField: () => undefined,
    translate: () => undefined,
    assetHref: () => undefined,
    icons: new Map(),
    keywords: new Map(),
    terrains: new Map(),
    tables: new Map(),
    measure: approximateMeasure,
    idPrefix: "",
    ...partial,
  };
}

/** Replaces {{name}} with field values; unknown names stay as written. */
export function resolveTemplate(template: string, ctx: RenderContext): string {
  return template.replace(
    /\{\{([^{}]+)\}\}/g,
    (m, name: string) => ctx.resolveField(name.trim()) ?? m,
  );
}
