import {
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import type { Template } from "@ttb/core";
import { renderTemplateSvg, type RenderContext } from "@ttb/render-svg";
import { toReact } from "../editor/toReact";
import { useI18n } from "../i18n/useI18n";
import { sheetLift, stackSheets, type Tilt } from "./stackLayers";

const DRAG_DEG_PER_PX = 0.4;
const KEY_DEG = 5;
const clamp = (v: number) => Math.max(-85, Math.min(85, v));

interface Props {
  template: Template;
  /** Render context of the card (its row's data already in it). */
  ctx: RenderContext;
  /** Extra px between neighbouring sheets: 0 = a tight stack, more = pulled apart. */
  spread: number;
  tilt: Tilt;
  onTilt(tilt: Tilt): void;
  /** Width of the drawing in px. */
  width: number;
}

/** Drag (or arrow keys) to turn the stack. */
function useTiltDrag(tilt: Tilt, onTilt: (t: Tilt) => void) {
  const from = useRef<{ x: number; y: number; tilt: Tilt } | null>(null);
  return {
    onPointerDown: (e: PointerEvent<HTMLDivElement>) => {
      e.currentTarget.setPointerCapture(e.pointerId);
      from.current = { x: e.clientX, y: e.clientY, tilt };
    },
    onPointerMove: (e: PointerEvent<HTMLDivElement>) => {
      const start = from.current;
      if (!start) return;
      const x = clamp(start.tilt.x - (e.clientY - start.y) * DRAG_DEG_PER_PX);
      onTilt({ x, y: clamp(start.tilt.y + (e.clientX - start.x) * DRAG_DEG_PER_PX) });
    },
    onPointerUp: () => void (from.current = null),
    onKeyDown: (e: KeyboardEvent<HTMLDivElement>) => {
      const step: Record<string, Tilt> = {
        ArrowUp: { x: KEY_DEG, y: 0 },
        ArrowDown: { x: -KEY_DEG, y: 0 },
        ArrowLeft: { x: 0, y: -KEY_DEG },
        ArrowRight: { x: 0, y: KEY_DEG },
      };
      const d = step[e.key];
      if (!d) return;
      e.preventDefault();
      onTilt({ x: clamp(tilt.x + d.x), y: clamp(tilt.y + d.y) });
    },
  };
}

/**
 * The card's physical layers as a 3D stack (CSS 3D): each layer drawn alone
 * and lifted by the thickness below it, pulled apart by `spread`.
 */
export function PlyStack3D({ template, ctx, spread, tilt, onTilt, width }: Props) {
  const { t } = useI18n();
  const sheets = useMemo(() => stackSheets(template), [template]);
  const arts = useMemo(
    () =>
      sheets.map((sheet, i) =>
        renderTemplateSvg(
          template,
          "face",
          {
            ...ctx,
            // Drawn as it comes off the press: no editor guides, holes see through.
            target: "digital",
            idPrefix: `${ctx.idPrefix}s${i}_`,
            plies: sheet.ply ? { kind: "only", ply: sheet.ply } : undefined,
          },
          { bleed: false },
        ),
      ),
    [sheets, template, ctx],
  );
  const [hover, setHover] = useState<string | null>(null);
  const height = (width * template.height) / template.width;
  const drag = useTiltDrag(tilt, onTilt);
  return (
    <div
      className="ply3d"
      role="img"
      tabIndex={0}
      aria-label={t("plies.view3d")}
      style={{ "--w": `${width}px`, "--h": `${height}px` } as CSSProperties}
      {...drag}
    >
      <div
        className="ply3d-stack"
        style={{ transform: `rotateX(${tilt.x}deg) rotateZ(${tilt.y}deg)` }}
      >
        {sheets.map((sheet, i) => (
          <div
            key={sheet.key}
            className={`ply3d-sheet${hover === sheet.key ? " hover" : ""}`}
            style={{ transform: `translateZ(${sheetLift(sheet, i, spread)}px)` }}
            title={sheet.name}
            data-ply={sheet.key}
            onPointerEnter={() => setHover(sheet.key)}
            onPointerLeave={() => setHover(null)}
          >
            {toReact(arts[i]!)}
          </div>
        ))}
      </div>
    </div>
  );
}
