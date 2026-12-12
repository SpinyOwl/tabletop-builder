import type { Node } from "@ttb/core";
import { useI18n } from "../../i18n/useI18n";
import { Section, SelectField } from "../fields";
import { layerLabel } from "../nodeLabel";

/** Picks which layer a repeat copies: its own content or a layer next to it, which takes its place. */
export function RepeatContentSection(props: {
  node: Extract<Node, { type: "repeat" }>;
  siblings: Node[];
  onPick(layerId: string): void;
}) {
  const { t } = useI18n();
  const label = (n: Node) => layerLabel(n, t);
  const { child } = props.node;
  return (
    <Section title={t("editor.repeatContent")} summary={label(child)}>
      <SelectField
        label={t("editor.repeatLayer")}
        value={child.id}
        options={[child, ...props.siblings].map((n) => ({ value: n.id, label: label(n) }))}
        onChange={(id) => id !== child.id && props.onPick(id)}
      />
    </Section>
  );
}
