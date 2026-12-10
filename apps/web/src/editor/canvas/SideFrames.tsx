import { useMemo, type ReactNode } from "react";
import type { Component } from "@ttb/core";
import { renderSide, type RenderContext } from "@ttb/render-svg";
import { useI18n } from "../../i18n/useI18n";
import { toReact } from "../toReact";
import { Guides } from "./Overlays";
import type { SideFrame } from "./sides";

const LABEL_PX = { font: 12, gap: 10 };

/** The card's paper with bleed, under its content. */
export function Paper({ component }: { component: Component }) {
  const b = component.bleed;
  return (
    <rect
      className="paper"
      x={-b}
      y={-b}
      width={component.width + 2 * b}
      height={component.height + 2 * b}
    />
  );
}

/** "Face" / "Back" over a side drawn side by side with the other one. */
export function SideLabel({ component, frame, px, active }: LabelProps) {
  const { t } = useI18n();
  return (
    <text
      className={active ? "side-label active" : "side-label"}
      x={frame.x + component.width / 2}
      y={-component.bleed - LABEL_PX.gap * px}
      fontSize={LABEL_PX.font * px}
      textAnchor="middle"
      pointerEvents="none"
    >
      {t(`side.${frame.side}`)}
    </text>
  );
}

interface LabelProps {
  component: Component;
  frame: SideFrame;
  px: number;
  active: boolean;
}

/** Content placed at a side's spot on the canvas. */
export function AtFrame({ frame, children }: { frame: SideFrame; children: ReactNode }) {
  return <g transform={frame.x ? `translate(${frame.x} 0)` : undefined}>{children}</g>;
}

interface OtherProps {
  component: Component;
  frame: SideFrame;
  renderCtx: RenderContext;
}

/** A side shown but not edited: drawn as is, a click on it switches editing to it. */
export function OtherSide({ component, frame, renderCtx }: OtherProps) {
  const rendered = useMemo(
    () => renderSide(component, frame.side, { ...renderCtx, idPrefix: `${renderCtx.idPrefix}o` }),
    [component, frame.side, renderCtx],
  );
  return (
    <AtFrame frame={frame}>
      <g className="side-other" pointerEvents="none" data-side={frame.side}>
        <defs>{rendered.defs.map((d, i) => toReact(d, i))}</defs>
        <Paper component={component} />
        {toReact(rendered.content)}
      </g>
    </AtFrame>
  );
}

interface OverlayProps {
  component: Component;
  frames: SideFrame[];
  active: SideFrame;
  px: number;
  showGuides: boolean;
}

/** Guides of the sides not edited and, with both shown, a label over each side. */
export function OtherSidesOverlay({ component, frames, active, px, showGuides }: OverlayProps) {
  const others = frames.filter((f) => f !== active);
  if (others.length === 0) return null;
  return (
    <>
      {showGuides &&
        others.map((f) => (
          <AtFrame key={f.side} frame={f}>
            <Guides component={component} px={px} />
          </AtFrame>
        ))}
      {frames.map((f) => (
        <SideLabel key={f.side} component={component} frame={f} px={px} active={f === active} />
      ))}
    </>
  );
}
