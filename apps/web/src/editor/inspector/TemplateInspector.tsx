import { CARD_SIZES, resizeTemplate, type Template } from "@ttb/core";
import { useI18n } from "../../i18n/useI18n";
import { useProjectStore } from "../../state/context";
import { getTemplate } from "../commands";
import { NumberField, Section, SelectField, TextField } from "../fields";
import { BackSection } from "./BackSection";
import { ShapeField } from "./ShapeField";
import { useShapeEditor } from "../shape/shapeStore";
import { Hint } from "../../ui/Hint";

export function TemplateInspector({ template }: { template: Template }) {
  const store = useProjectStore();
  const { t } = useI18n();
  const set = (fn: (c: Template) => void) =>
    store.getState().update((d) => fn(getTemplate(d, template.id)!));
  const preset =
    CARD_SIZES.find((p) => p.width === template.width && p.height === template.height)?.id ??
    "custom";

  return (
    <div className="inspector">
      <Section title={t("editor.template")}>
        <TextField
          label={t("common.name")}
          value={template.name}
          onChange={(v) => set((c) => void (c.name = v))}
        />
        <SelectField
          label={t("editor.sizePreset")}
          value={preset}
          options={[
            ...CARD_SIZES.map((p) => ({ value: p.id, label: `${p.label} ${p.width}×${p.height}` })),
            { value: "custom", label: t("editor.custom") },
          ]}
          onChange={(id) => {
            const p = CARD_SIZES.find((x) => x.id === id);
            if (p) set((c) => resizeTemplate(c, p.width, p.height));
          }}
        />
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
        <ShapeField
          shape={template.shape}
          onChange={(shape) => set((c) => void (c.shape = shape))}
        />
        <button
          type="button"
          className="btn"
          onClick={() => useShapeEditor.getState().setActive(true)}
        >
          {t("shape.edit")}
        </button>
        {template.shape.kind === "rect" && (
          <NumberField
            label={t("editor.radius")}
            unit="mm"
            value={template.radius}
            min={0}
            onChange={(v) => set((c) => void (c.radius = Math.max(0, v)))}
          />
        )}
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
      </Section>
      <BackSection template={template} />
      <Hint className="pad" text={t("editor.hintSelect")} />
    </div>
  );
}
