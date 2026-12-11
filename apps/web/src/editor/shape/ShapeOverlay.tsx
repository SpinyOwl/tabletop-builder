import {
  customShapePath,
  editableSegmentCount,
  type CustomShape,
  type PointRef,
  type ShapePoint,
  type Template,
} from "@ttb/core";
import { samePoint } from "./shapeStore";

const POINT_PX = 8;
const HANDLE_PX = 4;
const AXIS_OVERHANG_MM = 4;

interface Props {
  template: Template;
  shape: CustomShape;
  selection: readonly PointRef[];
  /** One screen pixel in mm. */
  px: number;
  /** Wide invisible strokes on the segments, so the pen can add points to them. */
  segments?: boolean;
  /** The pen's first click, before it makes a contour. */
  penStart?: { x: number; y: number } | undefined;
  /** The primitive being dragged out. */
  preview?: string | undefined;
}

const SEGMENT_HIT_PX = 10;

/** Path data of the segment from one point to the next. */
function segmentPath(from: ShapePoint, to: ShapePoint): string {
  const c1 = from.out ?? from;
  const c2 = to.in ?? to;
  const curve = from.out || to.in ? `C${c1.x} ${c1.y} ${c2.x} ${c2.y} ` : "L";
  return `M${from.x} ${from.y}${curve}${to.x} ${to.y}`;
}

/** Hit targets on the editable segments for the pen. */
function SegmentTargets({ shape, px }: { shape: CustomShape; px: number }) {
  return (
    <g className="shape-segments" strokeWidth={SEGMENT_HIT_PX * px}>
      {shape.contours.flatMap((contour, c) =>
        Array.from({ length: editableSegmentCount(shape, c) }, (_, i) => (
          <path
            key={`${c}:${i}`}
            d={segmentPath(contour.points[i]!, contour.points[(i + 1) % contour.points.length]!)}
            data-segment={`${c}:${i}`}
          />
        )),
      )}
    </g>
  );
}

/** Mirror axes through the trim box centre, a little past the bleed. */
function MirrorAxes({ template, shape, px }: Pick<Props, "template" | "shape" | "px">) {
  const reach = template.bleed + AXIS_OVERHANG_MM;
  const { width: w, height: h } = template;
  return (
    <g className="shape-axis" strokeWidth={px} strokeDasharray={`${4 * px} ${3 * px}`}>
      {shape.mirror.includes("x") && <line x1={w / 2} y1={-reach} x2={w / 2} y2={h + reach} />}
      {shape.mirror.includes("y") && <line x1={-reach} y1={h / 2} x2={w + reach} y2={h / 2} />}
    </g>
  );
}

/** Handles of a selected point: a line to each control point and a round grip. */
function Handles({ point, at, px }: { point: ShapePoint; at: PointRef; px: number }) {
  const r = HANDLE_PX * px;
  return (
    <>
      {(["in", "out"] as const).map((side) => {
        const h = point[side];
        if (!h) return null;
        return (
          <g key={side}>
            <line
              className="shape-handle-line"
              x1={point.x}
              y1={point.y}
              x2={h.x}
              y2={h.y}
              strokeWidth={px}
            />
            <circle
              className="shape-handle"
              cx={h.x}
              cy={h.y}
              r={r}
              strokeWidth={px}
              data-handle={`${at.contour}:${at.index}:${side}`}
            />
          </g>
        );
      })}
    </>
  );
}

/** The editable outline on the canvas: cut line, mirror axes, points and the selected points' handles. */
export function ShapeOverlay(props: Props) {
  const { template, shape, selection, px, penStart, preview } = props;
  const half = (POINT_PX / 2) * px;
  return (
    <g className="shape-overlay">
      <path className="shape-outline" d={customShapePath(shape, template)} strokeWidth={1.5 * px} />
      <MirrorAxes template={template} shape={shape} px={px} />
      {props.segments && <SegmentTargets shape={shape} px={px} />}
      {preview && <path className="shape-preview" d={preview} strokeWidth={1.5 * px} />}
      {penStart && (
        <circle className="shape-point selected" cx={penStart.x} cy={penStart.y} r={half} />
      )}
      {shape.contours.map((contour, c) =>
        contour.points.map((point, i) => {
          const at = { contour: c, index: i };
          const selected = selection.some((r) => samePoint(r, at));
          return (
            <g key={`${c}:${i}`}>
              {selected && <Handles point={point} at={at} px={px} />}
              <rect
                className={selected ? "shape-point selected" : "shape-point"}
                x={point.x - half}
                y={point.y - half}
                width={2 * half}
                height={2 * half}
                strokeWidth={1.5 * px}
                data-point={`${c}:${i}`}
              />
            </g>
          );
        }),
      )}
    </g>
  );
}
