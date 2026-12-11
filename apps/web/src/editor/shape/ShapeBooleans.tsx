import {
  SquaresExclude,
  SquaresIntersect,
  SquaresSubtract,
  SquaresUnite,
  type LucideIcon,
} from "lucide-react";
import type { Template } from "@ttb/core";
import { useI18n } from "../../i18n/useI18n";
import type { MessageKey } from "../../i18n/messages";
import { useProjectStore } from "../../state/context";
import { Icon } from "../../ui/Icon";
import type { BooleanOp } from "./booleans";
import { combineContours, pickedContours } from "./shapeOps";
import { useShapeEditor } from "./shapeStore";

const OPS: { op: BooleanOp; icon: LucideIcon; label: MessageKey }[] = [
  { op: "unite", icon: SquaresUnite, label: "shape.op.unite" },
  { op: "subtract", icon: SquaresSubtract, label: "shape.op.subtract" },
  { op: "intersect", icon: SquaresIntersect, label: "shape.op.intersect" },
  { op: "exclude", icon: SquaresExclude, label: "shape.op.exclude" },
];

/** Union, subtraction, intersection and exclusion of the contours that have picked points. */
export function ShapeBooleans({ template }: { template: Template }) {
  const { t } = useI18n();
  const store = useProjectStore();
  const { selection, forgetPoints } = useShapeEditor();
  const contours = pickedContours(selection);
  const ready = contours.length >= 2;
  const run = async (op: BooleanOp) => {
    if (await combineContours(store.getState(), template, { op, contours })) forgetPoints();
  };
  return (
    <div className="seg" role="group" aria-label={t("shape.ops")}>
      {OPS.map((x) => (
        <button
          key={x.op}
          type="button"
          className="tool"
          disabled={!ready}
          title={ready ? t(x.label) : `${t(x.label)}: ${t("shape.opsHint")}`}
          aria-label={t(x.label)}
          onClick={() => void run(x.op)}
        >
          <Icon of={x.icon} />
        </button>
      ))}
    </div>
  );
}
