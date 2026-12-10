import type { Size } from "@ttb/core";
import type { RenderContext, SvgEl } from "@ttb/render-svg";
import type { ExportCard } from "./plan";

/** What a source of extra PDF pages gets: one language's print items and its paper. */
export interface ExtraPageInput {
  cards: readonly ExportCard[];
  locale: string;
  paper: Size;
  ctx: RenderContext;
}

/** Pages a PDF adds after its sheets, such as the assembly sheet; none = []. */
export type ExtraPageSource = (input: ExtraPageInput) => SvgEl[];
