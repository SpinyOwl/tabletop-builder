import { useMemo } from "react";
import type { Component } from "@ttb/core";
import { renderSide, type RenderContext } from "@ttb/render-svg";
import { useEditor } from "../editorStore";
import { toReact } from "../toReact";
import { explodedSlots } from "./exploded";

const LABEL_PX = { font: 11, gap: 4 };

interface Props {
  component: Component;
  renderCtx: RenderContext;
  /** One screen pixel in mm. */
  px: number;
}

/** In the exploded view, each separate part drawn alone under the card, with its name. */
export function ExplodedParts({ component, renderCtx, px }: Props) {
  const on = useEditor((s) => s.exploded && s.side === "face");
  const slots = useMemo(
    () =>
      (on ? explodedSlots(component) : []).map((slot) => {
        const ctx = {
          ...renderCtx,
          idPrefix: `${renderCtx.idPrefix}x${slot.part.id}_`,
          mechanics: { kind: "part", part: slot.part.id } as const,
        };
        return { ...slot, rendered: renderSide(component, "face", ctx) };
      }),
    [on, component, renderCtx],
  );
  if (!slots.length) return null;
  return (
    <g className="exploded" pointerEvents="none" data-testid="exploded-parts">
      {slots.map(({ part, bounds, at, rendered }) => (
        <g key={part.id} transform={`translate(${at.x - bounds.x} ${at.y - bounds.y})`}>
          <defs>{rendered.defs.map((d, i) => toReact(d, i))}</defs>
          {toReact(rendered.content)}
          <rect
            className="exploded-frame"
            x={bounds.x}
            y={bounds.y}
            width={bounds.w}
            height={bounds.h}
            strokeWidth={px}
            strokeDasharray={`${3 * px} ${3 * px}`}
          />
          <text
            className="exploded-label"
            x={bounds.x}
            y={bounds.y - LABEL_PX.gap * px}
            fontSize={LABEL_PX.font * px}
          >
            {part.name}
          </text>
        </g>
      ))}
    </g>
  );
}
