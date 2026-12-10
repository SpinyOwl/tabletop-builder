import { useMemo } from "react";
import { startValue, type Component } from "@ttb/core";
import type { RenderContext } from "@ttb/render-svg";
import { useEditor } from "../editorStore";

/** Faded base so parts under it stay visible while editing. */
const HIDDEN_PARTS_OPACITY = 0.45;

/**
 * The canvas render context with the component's parts assembled at their
 * test positions (from the inspector), else at their start values; in the
 * exploded view, the base alone with its pivot marks.
 */
export function useMechanicsContext(component: Component, ctx: RenderContext): RenderContext {
  const values = useEditor((s) => s.jointValues);
  const showHidden = useEditor((s) => s.showHiddenParts);
  const exploded = useEditor((s) => s.exploded);
  return useMemo(() => {
    if (!component.parts.length) return ctx;
    if (exploded) return { ...ctx, mechanics: { kind: "base" } };
    const at = Object.fromEntries(
      component.joints.map((j) => [j.id, values[j.id] ?? startValue(j) ?? 0]),
    );
    const fadeBase = showHidden ? HIDDEN_PARTS_OPACITY : undefined;
    return { ...ctx, mechanics: { kind: "assembled", values: at, fadeBase } };
  }, [component.parts.length, component.joints, ctx, values, showHidden, exploded]);
}
