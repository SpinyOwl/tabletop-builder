import type { HoleNode } from "@ttb/core";
import { useI18n } from "../../i18n/useI18n";
import { NumberField, Section } from "../fields";
import { ShapeField } from "./ShapeField";
import type { Setter } from "./types";

/** A hole's shape and corner radius; it cuts through the layer or moving part it sits on. */
export function HoleSection({ node, set }: { node: HoleNode; set: Setter }) {
  const { t } = useI18n();
  return (
    <Section title={t("node.hole")}>
      <ShapeField shape={node.shape} onChange={(shape) => set("shape", shape)} />
      {node.shape.kind === "rect" && (
        <NumberField
          label={t("editor.radius")}
          unit="mm"
          min={0}
          value={node.radius}
          onChange={(v) => set("radius", Math.max(0, v))}
        />
      )}
      <p className="i-hint">{t("hole.hint")}</p>
    </Section>
  );
}
