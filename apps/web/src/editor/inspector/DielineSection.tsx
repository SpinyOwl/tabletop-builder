import type { DielineNode } from "@ttb/core";
import { useI18n } from "../../i18n/useI18n";
import { NumberField, Section, SelectField } from "../fields";
import { straightLength, straightLine } from "../dielines";
import type { Setter } from "./types";

/** Fold or cut, and the length of a straight line; the angle is the layer's rotation. */
export function DielineSection({ node, set }: { node: DielineNode; set: Setter }) {
  const { t } = useI18n();
  const length = straightLength(node.d);
  return (
    <Section title={t("editor.dielineSection")}>
      <SelectField
        label={t("editor.dielineKind")}
        value={node.kind}
        options={(["fold", "cut"] as const).map((kind) => ({
          value: kind,
          label: t(`dieline.${kind}`),
        }))}
        onChange={(kind) => set("kind", kind)}
      />
      {length !== undefined && (
        <NumberField
          label={t("editor.lineLength")}
          unit="mm"
          min={1}
          value={length}
          onChange={(v) => v > 0 && set("d", straightLine(v))}
        />
      )}
    </Section>
  );
}
