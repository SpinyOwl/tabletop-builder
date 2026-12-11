import {
  clearJoint,
  FASTENER_HOLES,
  findNode,
  maxValue,
  setJointType,
  startValue,
  updateJoint,
  windowNodes,
  type Component,
  type Fastener,
  type Joint,
  type Part,
  type RotateJoint,
  type SlideJoint,
} from "@ttb/core";
import { useI18n } from "../../i18n/useI18n";
import { useProjectStore } from "../../state/context";
import { getComponent } from "../commands";
import { useEditor } from "../editorStore";
import { CheckField, NumberField, Section, SelectField, TextField } from "../fields";
import { parseStart } from "../parts/partActions";
import { Hint } from "../../ui/Hint";

type Motion = Joint["type"] | "none";
type Patch = Record<string, unknown>;

/** Stops a fresh dial gets when stops are switched on: a half turn. */
const DEFAULT_STOPS = { min: 0, max: 180 };

/** Motion of the selected part: type, its geometry, start value and a test slider. */
export function JointSection({ component, part }: { component: Component; part: Part }) {
  const store = useProjectStore();
  const { t } = useI18n();
  const joint = component.joints.find((j) => j.part === part.id);
  const edit = (fn: (c: Component) => void) =>
    store.getState().update((d) => fn(getComponent(d, component.id)!));
  const patch = (p: Patch) => edit((c) => updateJoint(c, part.id, p));
  const setMotion = (m: Motion) =>
    edit((c) => (m === "none" ? clearJoint(c, part.id) : setJointType(c, part.id, m)));
  const motions = (["rotate", "slide", "none"] as const).map((value) => ({
    value,
    label: t(`joint.${value}`),
  }));

  return (
    <Section title={t("joint.title")}>
      <SelectField
        label={t("joint.motion")}
        value={joint?.type ?? "none"}
        options={motions}
        onChange={setMotion}
      />
      {joint?.type === "rotate" && <RotateFields joint={joint} patch={patch} />}
      {joint?.type === "slide" && <SlideFields joint={joint} patch={patch} />}
      {joint && <StartField joint={joint} patch={patch} />}
      {joint && <MotionTest joint={joint} />}
      <WindowList component={component} />
    </Section>
  );
}

function PointFields({
  label,
  point,
  onChange,
}: {
  label: string;
  point: { x: number; y: number };
  onChange(p: { x: number; y: number }): void;
}) {
  return (
    <div className="f-pair" aria-label={label}>
      <NumberField
        label={`${label} X`}
        short="X"
        unit="mm"
        value={point.x}
        onChange={(x) => onChange({ ...point, x })}
      />
      <NumberField
        label={`${label} Y`}
        short="Y"
        unit="mm"
        value={point.y}
        onChange={(y) => onChange({ ...point, y })}
      />
    </div>
  );
}

function StepsField({ joint, patch }: { joint: Joint; patch(p: Patch): void }) {
  const { t } = useI18n();
  return (
    <NumberField
      label={t("joint.steps")}
      value={joint.steps}
      step={1}
      min={1}
      placeholder={t("joint.smooth")}
      onChange={(steps) => patch({ steps: Math.max(1, Math.round(steps)) })}
    />
  );
}

function RotateFields({ joint, patch }: { joint: RotateJoint; patch(p: Patch): void }) {
  const { t } = useI18n();
  const hasStops = joint.min !== undefined || joint.max !== undefined;
  return (
    <>
      <PointFields
        label={t("joint.pivot")}
        point={joint.pivot}
        onChange={(pivot) => patch({ pivot })}
      />
      <StepsField joint={joint} patch={patch} />
      <CheckField
        label={t("joint.stops")}
        checked={hasStops}
        onChange={(on) => patch(on ? DEFAULT_STOPS : { min: undefined, max: undefined })}
      />
      {hasStops && (
        <div className="f-pair">
          <NumberField
            label={t("joint.min")}
            unit="°"
            step={1}
            value={joint.min ?? 0}
            onChange={(min) => patch({ min })}
          />
          <NumberField
            label={t("joint.max")}
            unit="°"
            step={1}
            value={joint.max ?? 360}
            onChange={(max) => patch({ max })}
          />
        </div>
      )}
      <FastenerFields fastener={joint.fastener} onChange={(fastener) => patch({ fastener })} />
    </>
  );
}

function FastenerFields({
  fastener,
  onChange,
}: {
  fastener: Fastener;
  onChange(f: Fastener): void;
}) {
  const { t } = useI18n();
  const kinds = (["brad", "grommet", "none"] as const).map((value) => ({
    value,
    label: t(`joint.fastener.${value}`),
  }));
  return (
    <>
      <SelectField
        label={t("joint.fastener")}
        value={fastener.kind}
        options={kinds}
        onChange={(kind) => onChange({ kind })}
      />
      {fastener.kind !== "none" && (
        <NumberField
          label={t("joint.hole")}
          unit="mm"
          step={0.5}
          min={0.5}
          value={fastener.hole}
          placeholder={String(FASTENER_HOLES[fastener.kind])}
          onChange={(hole) => onChange({ ...fastener, hole })}
        />
      )}
    </>
  );
}

function SlideFields({ joint, patch }: { joint: SlideJoint; patch(p: Patch): void }) {
  const { t } = useI18n();
  return (
    <>
      <PointFields
        label={t("joint.from")}
        point={joint.from}
        onChange={(from) => patch({ from })}
      />
      <PointFields label={t("joint.to")} point={joint.to} onChange={(to) => patch({ to })} />
      <StepsField joint={joint} patch={patch} />
    </>
  );
}

function StartField({ joint, patch }: { joint: Joint; patch(p: Patch): void }) {
  const { t } = useI18n();
  return (
    <TextField
      label={t("joint.start")}
      value={joint.start === undefined ? "" : String(joint.start)}
      onChange={(text) => patch({ start: parseStart(text) })}
    />
  );
}

/** Free dials have no stop, so the test slider covers one full turn of steps. */
function testRange(joint: Joint): number {
  return maxValue(joint) ?? joint.steps ?? 360;
}

function MotionTest({ joint }: { joint: Joint }) {
  const { t } = useI18n();
  const value = useEditor((s) => s.jointValues[joint.id]) ?? startValue(joint) ?? 0;
  const max = testRange(joint);
  return (
    <label className="f-row">
      <span className="f-label">{t("joint.test")}</span>
      <input
        type="range"
        min={0}
        max={max}
        step={joint.steps ? 1 : max / 100}
        value={value}
        aria-label={t("joint.test")}
        onChange={(e) => useEditor.getState().setJointValue(joint.id, Number(e.target.value))}
      />
      <span className="muted small">{Math.round(value * 100) / 100}</span>
    </label>
  );
}

function WindowList({ component }: { component: Component }) {
  const { t } = useI18n();
  const windows = windowNodes(component.face).map((id) => findNode(component.face, id)?.name || id);
  return (
    <Hint
      text={windows.length ? `${t("joint.windows")}: ${windows.join(", ")}` : t("joint.noWindows")}
    />
  );
}
