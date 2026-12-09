import type { Component } from "@ttb/core";
import { useI18n } from "../../i18n/useI18n";
import type { SnapGuide } from "./snapGuides";

const LABEL_PX = { font: 11, gap: 4 };
/** How far past the bleed a line runs, in screen pixels. */
const OVERRUN_PX = 16;

/** Magenta lines for what a dragged layer snapped to, labelled unless it is another layer. */
export function SnapLines({
  guides,
  component,
  px,
}: {
  guides: SnapGuide[];
  component: Component;
  px: number;
}) {
  const { t } = useI18n();
  const reach = component.bleed + OVERRUN_PX * px;
  return (
    <g className="snap-lines" pointerEvents="none" strokeWidth={px}>
      {guides.map((g) => {
        const vertical = g.axis === "x";
        const end = (vertical ? component.height : component.width) + reach;
        const label = g.kind === "layer" ? "" : t(`snap.${g.kind}`);
        return (
          <g key={`${g.axis}${g.at}`}>
            {vertical ? (
              <line x1={g.at} x2={g.at} y1={-reach} y2={end} />
            ) : (
              <line x1={-reach} x2={end} y1={g.at} y2={g.at} />
            )}
            {label && (
              <text
                x={vertical ? g.at - LABEL_PX.gap * px : end}
                y={vertical ? end : g.at - LABEL_PX.gap * px}
                fontSize={LABEL_PX.font * px}
                textAnchor="end"
              >
                {label}
              </text>
            )}
          </g>
        );
      })}
    </g>
  );
}
