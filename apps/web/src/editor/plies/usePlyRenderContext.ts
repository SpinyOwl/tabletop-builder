import { useMemo } from "react";
import type { Template } from "@ttb/core";
import type { RenderContext } from "@ttb/render-svg";
import { activePlyOf } from "./plyFrames";
import { usePlyEditor } from "./plyStore";

/** Opacity of layers other than the active one on the canvas. */
const FADE = 0.35;

/**
 * The canvas render context with the layer view: the whole stack with the
 * active layer solid (others faded, switched-off ones hidden), or the active
 * layer alone in solo mode. A template with one layer draws unchanged.
 */
export function usePlyRenderContext(template: Template, base: RenderContext): RenderContext {
  const { active: chosen, hidden, solo } = usePlyEditor();
  const active = activePlyOf(template, chosen);
  const layered = template.plies.length > 1;
  return useMemo(() => {
    if (!layered || !active) return base;
    const plies = solo
      ? { kind: "only" as const, ply: active }
      : { kind: "stack" as const, active, fade: FADE, hidden };
    return { ...base, plies };
  }, [base, layered, active, hidden, solo]);
}
