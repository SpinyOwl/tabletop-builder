import {
  PlyMaterialSchema,
  PlyPrintSchema,
  updatePly,
  type Ply,
  type PlyMaterial,
  type PlyPrint,
  type Template,
} from "@ttb/core";
import { useI18n } from "../../i18n/useI18n";
import { NumberField, Section, SelectField, TextField } from "../fields";
import { ShapeField } from "./ShapeField";
import { useShapeEditor } from "../shape/shapeStore";

interface Props {
  template: Template;
  ply: Ply;
  /** Applies a change to the stored template. */
  edit(fn: (c: Template) => void): void;
}

type OutlineChoice = "template" | "own";

/** Properties of the active physical layer: name, material, thickness, print sides, outline. */
export function PlySection({ template, ply, edit }: Props) {
  const { t } = useI18n();
  const set = (patch: Partial<Omit<Ply, "id" | "node">>) =>
    edit((c) => updatePly(c, ply.id, patch));
  const outline: OutlineChoice = ply.shape ? "own" : "template";
  return (
    <Section title={t("plies.section", { name: ply.name })}>
      <TextField label={t("common.name")} value={ply.name} onChange={(name) => set({ name })} />
      <div className="f-pair">
        <SelectField<PlyMaterial>
          label={t("plies.materialLabel")}
          value={ply.material}
          options={PlyMaterialSchema.options.map((m) => ({
            value: m,
            label: t(`plies.material.${m}`),
          }))}
          onChange={(material) => set({ material })}
        />
        <NumberField
          label={t("plies.thickness")}
          unit="mm"
          step={0.1}
          min={0.05}
          value={ply.thickness}
          onChange={(v) => v > 0 && set({ thickness: v })}
        />
      </div>
      <SelectField<PlyPrint>
        label={t("plies.printLabel")}
        value={ply.print}
        options={PlyPrintSchema.options.map((p) => ({ value: p, label: t(`plies.print.${p}`) }))}
        onChange={(print) => set({ print })}
      />
      <SelectField<OutlineChoice>
        label={t("plies.outline")}
        value={outline}
        options={[
          { value: "template", label: t("plies.outline.template") },
          { value: "own", label: t("plies.outline.own") },
        ]}
        onChange={(v) =>
          edit((c) => {
            const p = c.plies.find((x) => x.id === ply.id);
            if (!p) return;
            if (v === "template") delete p.shape;
            else p.shape = structuredClone(template.shape);
          })
        }
      />
      {ply.shape && <ShapeField shape={ply.shape} onChange={(shape) => set({ shape })} />}
      {ply.shape && (
        <button
          type="button"
          className="btn"
          onClick={() => useShapeEditor.getState().setActive(true, ply.id)}
        >
          {t("plies.editOutline")}
        </button>
      )}
    </Section>
  );
}
