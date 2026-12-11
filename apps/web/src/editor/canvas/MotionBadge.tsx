import { jointPose, partBounds, type Template, type Joint, type Part } from "@ttb/core";
import { useEditor } from "../editorStore";
import { shownValue, useSelectedJoint, useTestValue } from "../parts/useJointEdit";
import type { Pt } from "./geometry";
import { tickRadius } from "./jointHandles";

/** Badge text size, and its gap above the part or the dial's ticks, in screen pixels. */
const BADGE_PX = 11;
const GAP_PX = 8;

interface Props {
  template: Template;
  /** One screen pixel in mm. */
  px: number;
}

/** The selected moving part's test value, shown while the canvas test is on. */
export function MotionBadge({ template, px }: Props) {
  const testing = useEditor((s) => s.motionTest);
  const selected = useSelectedJoint(template);
  return testing && selected ? <Badge {...selected} template={template} px={px} /> : null;
}

/** Above a dial's ticks, or above the middle of a slid part where it now is. */
function badgeAt(template: Template, part: Part, joint: Joint, value: number): Pt | undefined {
  const b = partBounds(template.face, part);
  if (!b) return undefined;
  if (joint.type === "rotate") return { x: joint.pivot.x, y: joint.pivot.y - tickRadius(joint, b) };
  const pose = jointPose(joint, value);
  const shift = pose.type === "translate" ? pose : { dx: 0, dy: 0 };
  return { x: b.x + b.w / 2 + shift.dx, y: b.y + shift.dy };
}

function Badge({ template, part, joint, px }: Props & { part: Part; joint: Joint }) {
  const value = useTestValue(joint);
  const at = badgeAt(template, part, joint, value);
  if (!at) return null;
  return (
    <text
      className="motion-badge"
      x={at.x}
      y={at.y - GAP_PX * px}
      fontSize={BADGE_PX * px}
      strokeWidth={3 * px}
      textAnchor="middle"
      pointerEvents="none"
    >
      {`= ${shownValue(value)}`}
    </text>
  );
}
