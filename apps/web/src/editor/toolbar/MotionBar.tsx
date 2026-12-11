import { Play, RotateCcw } from "lucide-react";
import { snapValue, type Component, type Joint, type Part } from "@ttb/core";
import { useI18n } from "../../i18n/useI18n";
import { Icon } from "../../ui/Icon";
import { Stepper } from "./Stepper";
import { useEditor } from "../editorStore";
import {
  hasStops,
  restValue,
  shownValue,
  stepsPatch,
  stopsPatch,
  useJointEdit,
  useTestValue,
} from "../parts/useJointEdit";

interface Props {
  component: Component;
  part: Part;
  joint: Joint;
}

/** Test toggle, back to start and the current position of the selected part's joint. */
function TestControls({ joint }: { joint: Joint }) {
  const { t } = useI18n();
  const testing = useEditor((s) => s.motionTest);
  const value = useTestValue(joint);
  const { setMotionTest, setJointValue } = useEditor.getState();
  return (
    <>
      <button
        type="button"
        className="btn small"
        aria-pressed={testing}
        title={t("motion.checkHint")}
        onClick={() => setMotionTest(!testing)}
      >
        <Icon of={Play} size={14} />
        {t("motion.check")}
      </button>
      <button
        type="button"
        className="icon-btn"
        title={t("motion.reset")}
        aria-label={t("motion.reset")}
        onClick={() => setJointValue(joint.id, restValue(joint))}
      >
        <Icon of={RotateCcw} size={14} />
      </button>
      <span className="cb-text">{t("motion.now", { value: shownValue(value) })}</span>
    </>
  );
}

/** Moving part bar: its motion, a canvas test of it and the joint's steps, stops and start. */
export function MotionBar({ component, part, joint }: Props) {
  const { t } = useI18n();
  const { patch } = useJointEdit(component, part.id);
  const value = useTestValue(joint);
  const stops = joint.type === "rotate" && hasStops(joint);
  return (
    <>
      <span className="cb-text cb-chip">{`${part.name} · ${t(`joint.${joint.type}`)}`}</span>
      <span className="cb-sep" />
      <TestControls joint={joint} />
      <span className="cb-sep" />
      <Stepper
        label={t("joint.steps")}
        value={joint.steps}
        min={1}
        onChange={(n) => patch(stepsPatch(n))}
      />
      {joint.type === "rotate" && (
        <button
          type="button"
          className="btn small"
          aria-pressed={stops}
          title={t("motion.stopsHint")}
          onClick={() => patch(stopsPatch(!stops))}
        >
          {t("joint.stops")}
        </button>
      )}
      <button
        type="button"
        className="btn small"
        title={t("motion.startHereHint")}
        onClick={() => patch({ start: snapValue(joint, value) })}
      >
        {t("motion.startHere")}
      </button>
    </>
  );
}
