import { useState } from "react";
import { useStore } from "zustand";
import type { Template } from "@ttb/core";
import { useI18n } from "../../i18n/useI18n";
import { usePlatform } from "../../platform/context";
import { useProjectStore } from "../../state/context";
import { Section, SelectField } from "../fields";
import { ShapeField } from "../inspector/ShapeField";
import { applyShape, copyShapeFrom, importSvgShape } from "./shapeSources";
import { useShapeEditor } from "./shapeStore";

const NONE = "";

/** Where the outline can come from: a preset, another template or an SVG file. */
export function ShapeSourcesSection({ template }: { template: Template }) {
  const { t } = useI18n();
  const store = useProjectStore();
  const platform = usePlatform();
  const templates = useStore(store, (s) => s.project?.templates ?? []);
  const [refused, setRefused] = useState(false);
  const update = store.getState().update;
  const others = templates.filter((x) => x.id !== template.id);
  const fresh = () => useShapeEditor.getState().forgetPoints();

  const copy = (id: string) => {
    const source = others.find((x) => x.id === id);
    if (!source) return;
    fresh();
    copyShapeFrom(update, template.id, source);
  };
  const importSvg = async () => {
    fresh();
    setRefused(!(await importSvgShape(platform, update, template)));
  };

  return (
    <Section title={t("shape.sources")}>
      <ShapeField
        shape={template.shape}
        onChange={(shape) => {
          fresh();
          applyShape(update, template.id, shape);
        }}
      />
      <SelectField
        label={t("shape.copyFrom")}
        value={NONE}
        options={[
          { value: NONE, label: "—" },
          ...others.map((x) => ({ value: x.id, label: x.name })),
        ]}
        onChange={copy}
      />
      <button type="button" className="btn" onClick={() => void importSvg()}>
        {t("shape.importSvg")}
      </button>
      {refused && <p className="hint">{t("shape.importSvgRefused")}</p>}
    </Section>
  );
}
