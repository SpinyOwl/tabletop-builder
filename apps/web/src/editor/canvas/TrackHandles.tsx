import { pathSegments, type GroupNode, type TrackNode } from "@ttb/core";
import { pathHandles, type PathHandle } from "../track/trackPath";
import { fromNodeSpace } from "./nodeSpace";
import { editedTrack } from "./trackGestures";

const HANDLE_PX = 7;

/** The anchor a control point pulls on: c1 belongs to the start, c2 to the end. */
function anchorOf(node: TrackNode, h: PathHandle) {
  const s = pathSegments(node.d)[h.seg]!;
  return h.key === "c1" ? s.from : s.to;
}

/** Points and Bézier controls of a custom track path, dragged to reshape it. */
export function TrackHandles(props: { root: GroupNode; selection: string[]; px: number }) {
  const { root, px } = props;
  const node = editedTrack(root, props.selection);
  if (!node) return null;
  const at = (p: { x: number; y: number }) => fromNodeSpace(root, node, p);
  const size = HANDLE_PX * px;
  return (
    <g className="selection" strokeWidth={px * 1.2}>
      {pathHandles(node.d).map((h) => {
        const p = at(h.at);
        const id = `${h.seg}:${h.key}`;
        if (!h.control) {
          const box = { x: p.x - size / 2, y: p.y - size / 2, width: size, height: size };
          return <rect key={id} className="handle" data-track-point={id} {...box} />;
        }
        const a = at(anchorOf(node, h));
        return (
          <g key={id}>
            <line
              x1={a.x}
              y1={a.y}
              x2={p.x}
              y2={p.y}
              style={{ stroke: "var(--selection)" }}
              strokeDasharray={`${3 * px} ${3 * px}`}
              pointerEvents="none"
            />
            <circle className="handle" data-track-point={id} cx={p.x} cy={p.y} r={size / 2} />
          </g>
        );
      })}
    </g>
  );
}
