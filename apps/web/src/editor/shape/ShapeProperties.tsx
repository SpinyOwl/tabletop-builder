import { useState } from "react";
import {
  placePoint,
  resizeTemplate,
  setPointType,
  type CustomShape,
  type Mirror,
  type PointRef,
  type Project,
  type ShapePointType,
  type Template,
} from "@ttb/core";
import { useI18n } from "../../i18n/useI18n";
import { useProjectStore } from "../../state/context";
import { Hint } from "../../ui/Hint";
import { getTemplate } from "../commands";
import { NumberField, Section, SelectField } from "../fields";
import { draftShape, fitShapeBox } from "./editableShape";
import { changeMirror } from "./shapeOps";
import { ShapeSourcesSection } from "./ShapeSourcesSection";
import { ShapeChecks } from "./ShapeChecks";
import { useShapeEditor } from "./shapeStore";

const TYPES: ShapePointType[] = ["corner", "smooth", "symmetric"];
const MIRRORS: Mirror[] = ["none", "x", "y", "xy"];

type Update = (recipe: (draft: Project) => void) => void;

/** Edits the template's points, then refits the trim box to the outline, as every shape edit does. */
function editPoints(update: Update, templateId: string, fn: (shape: CustomShape) => void): void {
  update((d) => {
    fn(draftShape(d, templateId));
    fitShapeBox(getTemplate(d, templateId)!);
  });
}

/** Size, bleed and safe area of the whole outline. */
function ShapeSection({ template, update }: { template: Template; update: Update }) {
  const { t } = useI18n();
  const set = (fn: (c: Template) => void) => update((d) => fn(getTemplate(d, template.id)!));
  return (
    <Section title={t("shape.section")}>
      <div className="f-pair">
        <NumberField
          label={t("size.width")}
          unit="mm"
          value={template.width}
          min={1}
          onChange={(v) => v > 0 && set((c) => resizeTemplate(c, v, c.height))}
        />
        <NumberField
          label={t("size.height")}
          unit="mm"
          value={template.height}
          min={1}
          onChange={(v) => v > 0 && set((c) => resizeTemplate(c, c.width, v))}
        />
      </div>
      <div className="f-pair">
        <NumberField
          label={t("editor.bleed")}
          unit="mm"
          value={template.bleed}
          min={0}
          onChange={(v) => set((c) => void (c.bleed = Math.max(0, v)))}
        />
        <NumberField
          label={t("editor.safe")}
          unit="mm"
          value={template.safe}
          min={0}
          onChange={(v) => set((c) => void (c.safe = Math.max(0, v)))}
        />
      </div>
      <MirrorField template={template} />
    </Section>
  );
}

/** Mirror axes of the outline; turning one on keeps the left or top part. */
function MirrorField({ template }: { template: Template }) {
  const { t } = useI18n();
  const store = useProjectStore();
  const [refused, setRefused] = useState(false);
  const mirror = template.shape.kind === "custom" ? template.shape.mirror : "none";
  const pick = async (next: Mirror) => {
    useShapeEditor.getState().forgetPoints();
    setRefused(!(await changeMirror(store.getState(), template, next)));
  };
  return (
    <>
      <SelectField
        label={t("shape.mirror")}
        value={mirror}
        options={MIRRORS.map((v) => ({ value: v, label: t(`shape.mirror.${v}`) }))}
        onChange={(v) => void pick(v)}
      />
      {refused && <p className="hint">{t("shape.mirrorRefused")}</p>}
    </>
  );
}

/** Corner radius of several picked corners at once. */
function CornersSection(props: { template: Template; shape: CustomShape; refs: PointRef[] }) {
  const { t } = useI18n();
  const update = useProjectStore().getState().update;
  const corners = props.refs
    .map((r) => props.shape.contours[r.contour]?.points[r.index])
    .filter((p) => p?.type === "corner");
  if (corners.length === 0) return null;
  const setRadius = (v: number) =>
    editPoints(update, props.template.id, (shape) => {
      for (const r of props.refs) {
        const p = shape.contours[r.contour]?.points[r.index];
        if (p?.type === "corner") p.radius = Math.max(0, v);
      }
    });
  return (
    <Section title={t("shape.selected", { n: props.refs.length })}>
      <NumberField
        label={t("shape.radius")}
        unit="mm"
        value={corners[0]!.radius}
        min={0}
        onChange={setRadius}
      />
    </Section>
  );
}

/** Place, type and corner radius of the one picked point. */
function PointSection(props: {
  template: Template;
  shape: CustomShape;
  at: PointRef;
  update: Update;
}) {
  const { template, shape, at, update } = props;
  const { t } = useI18n();
  const point = shape.contours[at.contour]?.points[at.index];
  if (!point) return null;
  const edit = (fn: (s: CustomShape) => void) => editPoints(update, template.id, fn);
  return (
    <Section title={t("shape.pointSection", { n: at.index + 1 })}>
      <div className="f-pair">
        <NumberField
          label="X"
          unit="mm"
          value={point.x}
          onChange={(x) => edit((s) => placePoint(s, at, { x, y: point.y }, template))}
        />
        <NumberField
          label="Y"
          unit="mm"
          value={point.y}
          onChange={(y) => edit((s) => placePoint(s, at, { x: point.x, y }, template))}
        />
      </div>
      <SelectField
        label={t("shape.type")}
        value={point.type}
        options={TYPES.map((v) => ({ value: v, label: t(`shape.type.${v}`) }))}
        onChange={(type) => edit((s) => setPointType(s, at, type))}
      />
      {point.type === "corner" && (
        <NumberField
          label={t("shape.radius")}
          unit="mm"
          value={point.radius}
          min={0}
          onChange={(v) =>
            edit((s) => void (s.contours[at.contour]!.points[at.index]!.radius = Math.max(0, v)))
          }
        />
      )}
    </Section>
  );
}

/** The Shape mode's Properties: the outline, then the picked point. */
export function ShapeProperties({ template, shape }: { template: Template; shape: CustomShape }) {
  const { t } = useI18n();
  const update = useProjectStore().getState().update;
  const selection = useShapeEditor((s) => s.selection);
  const plyId = useShapeEditor((s) => s.ply);
  const ply = template.plies.find((p) => p.id === plyId);
  return (
    <div className="inspector">
      {ply && <Hint className="pad" text={t("plies.editingOutline", { name: ply.name })} />}
      <ShapeSection template={template} update={update} />
      <ShapeSourcesSection template={template} />
      {selection.length === 1 && (
        <PointSection template={template} shape={shape} at={selection[0]!} update={update} />
      )}
      {selection.length > 1 && (
        <CornersSection template={template} shape={shape} refs={selection} />
      )}
      {selection.length === 0 && <Hint className="pad" text={t("shape.pickHint")} />}
      <ShapeChecks template={template} />
    </div>
  );
}
