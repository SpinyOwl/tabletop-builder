import type { Component } from "@ttb/core";
import { useI18n } from "../../i18n/useI18n";
import { formatSizeMm } from "../units";
import { HANDLES, handlePoint, type Box } from "./geometry";
import { HATCH_FILL } from "./Mat";

const HANDLE_PX = 8;
const CROP_GAP_PX = 3;
const CROP_LEN_PX = 14;
const LABEL_PX = { font: 11, gap: 6, height: 18, charWidth: 6.4 };

/** Rectangle with rounded corners as a path, so it can cut a hole with evenodd. */
function roundedRect(x: number, y: number, w: number, h: number, r: number): string {
  const k = Math.min(r, w / 2, h / 2);
  return (
    `M${x + k} ${y}H${x + w - k}A${k} ${k} 0 0 1 ${x + w} ${y + k}V${y + h - k}` +
    `A${k} ${k} 0 0 1 ${x + w - k} ${y + h}H${x + k}A${k} ${k} 0 0 1 ${x} ${y + h - k}` +
    `V${y + k}A${k} ${k} 0 0 1 ${x + k} ${y}Z`
  );
}

/** Printer's crop marks: the trim lines continued outside the bleed at each corner. */
function cropMarks(W: number, H: number, b: number, px: number): string {
  const from = b + CROP_GAP_PX * px;
  const to = from + CROP_LEN_PX * px;
  const marks: string[] = [];
  for (const x of [0, W])
    for (const y of [0, H]) {
      const sx = x === 0 ? -1 : 1;
      const sy = y === 0 ? -1 : 1;
      marks.push(`M${x + sx * from} ${y}H${x + sx * to}`, `M${x} ${y + sy * from}V${y + sy * to}`);
    }
  return marks.join("");
}

/** Hatched bleed, crop marks and the safe area; `px` is one screen pixel in mm. */
export function Guides({ component, px }: { component: Component; px: number }) {
  const { bleed: b, width: W, height: H, safe } = component;
  return (
    <g className="guides" pointerEvents="none" strokeWidth={px}>
      <path
        className="bleed"
        d={`M${-b} ${-b}h${W + 2 * b}v${H + 2 * b}h${-W - 2 * b}Z ${roundedRect(0, 0, W, H, component.radius)}`}
        fill={`url(#${HATCH_FILL})`}
        fillRule="evenodd"
      />
      <path className="crop-marks" d={cropMarks(W, H, b, px)} />
      <rect
        className="safe"
        x={safe}
        y={safe}
        width={Math.max(0, W - 2 * safe)}
        height={Math.max(0, H - 2 * safe)}
        strokeDasharray={`${3 * px} ${3 * px}`}
      />
    </g>
  );
}

/** A small filled tag on the canvas, centred on x with its top at y; sized in screen pixels. */
export function CanvasTag({ text, x, y, px }: { text: string; x: number; y: number; px: number }) {
  const w = (text.length * LABEL_PX.charWidth + 12) * px;
  const h = LABEL_PX.height * px;
  return (
    <g className="size-label" pointerEvents="none">
      <rect x={x - w / 2} y={y} width={w} height={h} rx={3 * px} />
      <text x={x} y={y + h / 2} fontSize={LABEL_PX.font * px} dominantBaseline="central">
        {text}
      </text>
    </g>
  );
}

/** "W × H mm" tag under a single selection, so size reads without the inspector. */
function SizeLabel({ box, px }: { box: Box; px: number }) {
  const { t } = useI18n();
  const text = formatSizeMm(+box.w.toFixed(1), +box.h.toFixed(1), t);
  return (
    <CanvasTag text={text} x={box.x + box.w / 2} y={box.y + box.h + LABEL_PX.gap * px} px={px} />
  );
}

interface SelectionProps {
  boxes: { id: string; b: Box }[];
  handles: Box | undefined;
  marquee: Box | null;
  px: number;
}

export function SelectionLayer({ boxes, handles, marquee, px }: SelectionProps) {
  const half = (HANDLE_PX / 2) * px;
  return (
    <g className="selection" strokeWidth={px * 1.5}>
      {boxes.map(({ id, b }) => (
        <rect key={id} x={b.x} y={b.y} width={b.w} height={b.h} pointerEvents="none" />
      ))}
      {handles &&
        HANDLES.map((hd) => {
          const at = handlePoint(handles, hd);
          return (
            <rect
              key={hd}
              className={`handle h-${hd}`}
              data-handle={hd}
              x={at.x - half}
              y={at.y - half}
              width={HANDLE_PX * px}
              height={HANDLE_PX * px}
            />
          );
        })}
      {boxes.length === 1 && !marquee && <SizeLabel box={boxes[0]!.b} px={px} />}
      {marquee && (
        <rect
          className="marquee"
          x={marquee.x}
          y={marquee.y}
          width={marquee.w}
          height={marquee.h}
          pointerEvents="none"
        />
      )}
    </g>
  );
}
