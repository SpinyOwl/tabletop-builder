import type { SvgEl } from "@ttb/render-svg";

/** A font file the engine may draw text with; several files may share a family. */
export interface HtmlFont {
  family: string;
  weight: number;
  italic: boolean;
  bytes: Uint8Array;
}

export interface HtmlRenderRequest {
  html: string;
  /** Stylesheets in cascade order. */
  css: string[];
  /** Block size in mm. */
  width: number;
  height: number;
  /** Prefix for ids inside the result, so several blocks can share one SVG. */
  idPrefix: string;
}

/** A line of one text node as laid out, relative to its box. */
export interface LayoutRun {
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

/** A box as the engine laid it out, in mm from the block's top-left corner. */
export interface LayoutBox {
  x: number;
  y: number;
  width: number;
  height: number;
  runs: LayoutRun[];
  children: LayoutBox[];
}

export interface HtmlRenderResult {
  /** Drawing in mm with its origin at the block's top-left corner. */
  content: SvgEl;
  /** Some text runs past its box. */
  overflow: boolean;
  /** Where the boxes and text lines went, to find what a point on the drawing shows. */
  layout: LayoutBox;
}

/** Draws prepared markup to SVG. Implemented by Takumi; kept small so it can be swapped. */
export interface HtmlEngine {
  /** Fonts must be added before a render that uses them; adding the same file again is a no-op. */
  addFonts(fonts: readonly HtmlFont[]): Promise<void>;
  render(request: HtmlRenderRequest): Promise<HtmlRenderResult>;
}

/** CSS reference pixel: 1 mm = 96 / 25.4 px. */
export const PX_PER_MM = 96 / 25.4;
