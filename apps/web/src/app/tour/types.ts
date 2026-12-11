import type { MessageKey } from "../../i18n/messages";
import type { HotkeyId } from "../../keymap/catalog";

/** Where the popover sits relative to the highlighted element. */
export type TourSide = "top" | "bottom" | "left" | "right" | "inside";

/** Values a tour fills its routes with, e.g. the ids of the demo project. */
export type TourContext = Readonly<Record<string, string>>;

export interface TourStep {
  id: string;
  /**
   * Route to open before the step; the step waits for its target there. No
   * route from the context (e.g. the project has no deck) passes the step over.
   */
  route?: (context: TourContext) => string | undefined;
  /** The `data-tour` mark of the highlighted element; none = a centred card. */
  target?: string;
  side?: TourSide;
  /** App command that shows the target when it is hidden, e.g. a collapsed side panel. */
  reveal?: string;
  title: MessageKey;
  text: MessageKey;
  /** Placeholders in the text filled with the current key of an action: `{play}` → "F5". */
  keys?: Readonly<Record<string, HotkeyId>>;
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
