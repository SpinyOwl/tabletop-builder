import { useRef, type PointerEvent as RPointerEvent } from "react";
import { partBounds, updateJoint, type Component, type Part } from "@ttb/core";
import { useI18n } from "../../i18n/useI18n";
import { useProjectStore } from "../../state/context";
import { getComponent } from "../commands";
import type { Side } from "../editorStore";
import { selectedPart } from "../parts/useJointEdit";
import {
  dialTicks,
  dragHandle,
  jointHandles,
  slideTicks,
  stopsArc,
  tickRadius,
  type JointHandleKey,
} from "./jointHandles";

const HANDLE_PX = 9;
/** Handle tags: text size, and their gap below the handle, in screen pixels. */
const TAG_PX = 10;
const TAG_GAP_PX = 6;

interface Props {
  component: Component;
  part: Part;
  /** One screen pixel in mm. */
  px: number;
}

/** Joint handles of the part whose layers are selected on the face, if any. */
export function SelectedJointHandles({
  component,
  side,
  selection,
  px,
  hidden,
}: {
  component: Component;
  side: Side;
  selection: string[];
  px: number;
  /** Hidden while another canvas gesture runs. */
  hidden: boolean;
}) {
  const part = hidden ? undefined : selectedPart(component, side, selection);
  return part ? <JointHandles component={component} part={part} px={px} /> : null;
}

/** Pivot or slide-end handles of the selected part, with its step ticks and stops arc. */
export function JointHandles({ component, part, px }: Props) {
  const store = useProjectStore();
  const { t } = useI18n();
  const layer = useRef<SVGGElement>(null);
  const dragging = useRef<JointHandleKey | null>(null);
  const joint = component.joints.find((j) => j.part === part.id);
  const bounds = partBounds(component.face, part);
  if (!joint || !bounds) return null;

  /** Pointer in this layer's mm, i.e. the edited side's coordinates. */
  const local = (e: RPointerEvent) => {
    const m = layer.current?.getScreenCTM()?.inverse();
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m);
    return { x: p.x, y: p.y };
  };
  const down = (key: JointHandleKey) => (e: RPointerEvent<SVGCircleElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragging.current = key;
    store.getState().begin();
  };
  const move = (e: RPointerEvent) => {
    const key = dragging.current;
    if (!key) return;
    e.stopPropagation();
    const patch = dragHandle(key, local(e), bounds, px);
    store.getState().update((d) => updateJoint(getComponent(d, component.id)!, part.id, patch));
  };
  const up = (e: RPointerEvent) => {
    if (!dragging.current) return;
    e.stopPropagation();
    dragging.current = null;
    store.getState().commit();
  };

  const handles = jointHandles(joint, bounds);
  const r = joint.type === "rotate" ? tickRadius(joint, bounds) : 0;
  const guide =
    joint.type === "rotate"
      ? dialTicks(joint, r) + stopsArc(joint, r)
      : slideTicks(handles[0]!.at, handles[1]!.at, joint.steps);
  return (
    <g ref={layer} className="joint-handles" strokeWidth={px * 1.5}>
      <path className="joint-guide" d={guide} pointerEvents="none" />
      {joint.type === "slide" && (
        <line
          className="joint-track"
          x1={handles[0]!.at.x}
          y1={handles[0]!.at.y}
          x2={handles[1]!.at.x}
          y2={handles[1]!.at.y}
          strokeDasharray={`${4 * px} ${3 * px}`}
          pointerEvents="none"
        />
      )}
      {handles.map((h) => (
        <text
          key={`tag-${h.key}`}
          className="joint-tag"
          x={h.at.x}
          y={h.at.y + (HANDLE_PX / 2 + TAG_GAP_PX + TAG_PX) * px}
          fontSize={TAG_PX * px}
          textAnchor="middle"
          pointerEvents="none"
        >
          {t(`joint.tag.${h.key}`)}
        </text>
      ))}
      {handles.map((h) => (
        <circle
          key={h.key}
          className={`joint-handle jh-${h.key}`}
          data-joint-handle={h.key}
          cx={h.at.x}
          cy={h.at.y}
          r={(HANDLE_PX / 2) * px}
          onPointerDown={down(h.key)}
          onPointerMove={move}
          onPointerUp={up}
        >
          <title>{t(`joint.${h.key}`)}</title>
        </circle>
      ))}
    </g>
  );
}
