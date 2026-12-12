import type { PathNode } from "@ttb/core";
import { useI18n } from "../../i18n/useI18n";
import { Hint } from "../../ui/Hint";
import { NumberField, Section } from "../fields";
import type { Setter } from "./types";

/** An outline layer's distance from the cut line; the editor re-derives its path. */
export function OutlineSection({ node, set }: { node: PathNode; set: Setter }) {
  const { t } = useI18n();
  if (!node.outline) return null;
  return (
    <Section title={t("node.outline")}>
      <NumberField
        label={t("editor.outlineOffset")}
        unit="mm"
        step={0.5}
        value={node.outline.offset}
        onChange={(v) => set("outline.offset", v)}
      />
      <Hint text={t("editor.outlineHint")} />
    </Section>
  );
}
