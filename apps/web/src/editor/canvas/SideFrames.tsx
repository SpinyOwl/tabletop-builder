import { useMemo, type ReactNode } from "react";
import { outlinePath, type Template } from "@ttb/core";
import { renderSide, type RenderContext } from "@ttb/render-svg";
import { useI18n } from "../../i18n/useI18n";
import { toReact } from "../toReact";
import { Guides } from "./Overlays";
import type { SideFrame } from "./sides";

const LABEL_PX = { font: 12, gap: 10 };

/** The card's paper with bleed, under its content, cut to the template's shape. */
export function Paper({ template }: { template: Template }) {
  return <path className="paper" d={outlinePath(template, template.bleed)} />;
}

/** "Face" / "Back" over a side drawn side by side with the other one. */
export function SideLabel({ template, frame, px, active }: LabelProps) {
  const { t } = useI18n();
  return (
    <text
      className={active ? "side-label active" : "side-label"}
      x={frame.x + template.width / 2}
      y={-template.bleed - LABEL_PX.gap * px}
      fontSize={LABEL_PX.font * px}
      textAnchor="middle"
      pointerEvents="none"
    >
      {t(`side.${frame.side}`)}
    </text>
  );
}

interface LabelProps {
  template: Template;
  frame: SideFrame;
  px: number;
  active: boolean;
}

/** Content placed at a side's spot on the canvas. */
export function AtFrame({ frame, children }: { frame: SideFrame; children: ReactNode }) {
  return <g transform={frame.x ? `translate(${frame.x} 0)` : undefined}>{children}</g>;
}

interface OtherProps {
  template: Template;
  frame: SideFrame;
  renderCtx: RenderContext;
}

/** A side shown but not edited: drawn as is, a click on it switches editing to it. */
export function OtherSide({ template, frame, renderCtx }: OtherProps) {
  const rendered = useMemo(
    () => renderSide(template, frame.side, { ...renderCtx, idPrefix: `${renderCtx.idPrefix}o` }),
    [template, frame.side, renderCtx],
  );
  return (
    <AtFrame frame={frame}>
      <g className="side-other" pointerEvents="none" data-side={frame.side}>
        <defs>{rendered.defs.map((d, i) => toReact(d, i))}</defs>
        <Paper template={template} />
        {toReact(rendered.content)}
      </g>
    </AtFrame>
  );
}

interface OverlayProps {
  template: Template;
  frames: SideFrame[];
  active: SideFrame;
  px: number;
  showGuides: boolean;
}

/** Guides of the sides not edited and, with both shown, a label over each side. */
export function OtherSidesOverlay({ template, frames, active, px, showGuides }: OverlayProps) {
  const others = frames.filter((f) => f !== active);
  if (others.length === 0) return null;
  return (
    <>
      {showGuides &&
        others.map((f) => (
          <AtFrame key={f.side} frame={f}>
            <Guides template={template} px={px} />
          </AtFrame>
        ))}
      {frames.map((f) => (
        <SideLabel key={f.side} template={template} frame={f} px={px} active={f === active} />
      ))}
    </>
  );
}
