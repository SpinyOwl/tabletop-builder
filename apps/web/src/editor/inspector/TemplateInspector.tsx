import { CARD_SIZES, type Component } from "@ttb/core";
import { useI18n } from "../../i18n/useI18n";
import { useProjectStore } from "../../state/context";
import { getComponent } from "../commands";
import { NumberField, Section, SelectField, TextField } from "../fields";
import { BackSection } from "./BackSection";
import { ShapeField } from "./ShapeField";
import { Hint } from "../../ui/Hint";

export function ComponentInspector({ component }: { component: Component }) {
  const store = useProjectStore();
  const { t } = useI18n();
  const set = (fn: (c: Component) => void) =>
    store.getState().update((d) => fn(getComponent(d, component.id)!));
  const preset =
    CARD_SIZES.find((p) => p.width === component.width && p.height === component.height)?.id ??
    "custom";

  return (
    <div className="inspector">
      <Section title={t("editor.component")}>
        <TextField
          label={t("common.name")}
          value={component.name}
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
            if (p) set((c) => void ((c.width = p.width), (c.height = p.height)));
          }}
        />
        <div className="f-pair">
          <NumberField
            label={t("size.width")}
            unit="mm"
            value={component.width}
            min={1}
            onChange={(v) => v > 0 && set((c) => void (c.width = v))}
          />
          <NumberField
            label={t("size.height")}
            unit="mm"
            value={component.height}
            min={1}
            onChange={(v) => v > 0 && set((c) => void (c.height = v))}
          />
        </div>
        <ShapeField
          shape={component.shape}
          onChange={(shape) => set((c) => void (c.shape = shape))}
        />
        {component.shape.kind === "rect" && (
          <NumberField
            label={t("editor.radius")}
            unit="mm"
            value={component.radius}
            min={0}
            onChange={(v) => set((c) => void (c.radius = Math.max(0, v)))}
          />
        )}
        <div className="f-pair">
          <NumberField
            label={t("editor.bleed")}
            unit="mm"
            value={component.bleed}
            min={0}
            onChange={(v) => set((c) => void (c.bleed = Math.max(0, v)))}
          />
          <NumberField
            label={t("editor.safe")}
            unit="mm"
            value={component.safe}
            min={0}
            onChange={(v) => set((c) => void (c.safe = Math.max(0, v)))}
          />
        </div>
      </Section>
      <BackSection component={component} />
      <Hint className="pad" text={t("editor.hintSelect")} />
    </div>
  );
}
