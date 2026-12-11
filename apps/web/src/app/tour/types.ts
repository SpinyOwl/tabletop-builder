import type { MessageKey } from "../../i18n/messages";

/** Where the popover sits relative to the highlighted element. */
export type TourSide = "top" | "bottom" | "left" | "right" | "inside";

/** Values a tour fills its routes with, e.g. the ids of the demo project. */
export type TourContext = Readonly<Record<string, string>>;

export interface TourStep {
  id: string;
  /** Route to open before the step; the step waits for its target there. */
  route?: (context: TourContext) => string;
  /** The `data-tour` mark of the highlighted element; none = a centred card. */
  target?: string;
  side?: TourSide;
  title: MessageKey;
  text: MessageKey;
  /**
   * A "try it" step: the highlighted element takes clicks and keys, and the
   * step moves on by itself once the location matches.
   */
  advanceOnRoute?: RegExp;
}

export interface Tour {
  id: string;
  steps: readonly TourStep[];
}
