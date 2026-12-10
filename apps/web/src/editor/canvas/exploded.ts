import { partBounds, type Component, type Part, type Rect } from "@ttb/core";

/** Space between the card and the parts row, and between parts, in mm. */
export const EXPLODED_GAP_MM = 8;

export interface ExplodedSlot {
  part: Part;
  /** The part's bounds where it sits on the card. */
  bounds: Rect;
  /** Where its top-left corner goes in the exploded row. */
  at: { x: number; y: number };
}

/** Separate parts laid out in a row under the card, as they come off the sheet. */
export function explodedSlots(component: Component): ExplodedSlot[] {
  const y = component.height + component.bleed + EXPLODED_GAP_MM;
  let x = 0;
  const slots: ExplodedSlot[] = [];
  for (const part of component.parts) {
    const bounds = part.separate ? partBounds(component.face, part) : undefined;
    if (!bounds) continue;
    slots.push({ part, bounds, at: { x, y } });
    x += bounds.w + EXPLODED_GAP_MM;
  }
  return slots;
}
