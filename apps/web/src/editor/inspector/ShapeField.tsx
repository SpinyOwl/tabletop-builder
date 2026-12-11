import type { Shape } from "@ttb/core";
import { useI18n } from "../../i18n/useI18n";
import { SelectField } from "../fields";

type ShapeChoice = "rect" | "ellipse" | "hexPointy" | "hexFlat" | "custom";

const CHOICES: Record<Exclude<ShapeChoice, "custom">, Shape> = {
  rect: { kind: "rect" },
  ellipse: { kind: "ellipse" },
  hexPointy: { kind: "hex", orientation: "pointy" },
  hexFlat: { kind: "hex", orientation: "flat" },
};

function choiceOf(shape: Shape): ShapeChoice {
  if (shape.kind === "hex") return shape.orientation === "flat" ? "hexFlat" : "hexPointy";
  return shape.kind;
}

/** Picks the outline a template is cut along; a custom outline is shown only while it is set. */
export function ShapeField({ shape, onChange }: { shape: Shape; onChange(shape: Shape): void }) {
  const { t } = useI18n();
  const current = choiceOf(shape);
  const keys = Object.keys(CHOICES) as Exclude<ShapeChoice, "custom">[];
  const options = [
    ...keys.map((value) => ({ value: value as ShapeChoice, label: t(`shape.${value}`) })),
    ...(current === "custom" ? [{ value: "custom" as const, label: t("shape.custom") }] : []),
  ];
  return (
    <SelectField
      label={t("editor.shape")}
      value={current}
      options={options}
      onChange={(v) => v !== "custom" && onChange(CHOICES[v])}
    />
  );
}
