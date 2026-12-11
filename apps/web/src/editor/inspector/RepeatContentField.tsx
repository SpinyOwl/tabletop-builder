import type { Node } from "@ttb/core";
import { useI18n } from "../../i18n/useI18n";
import { SelectField } from "../fields";

/** Picks which layer a repeat copies: its own content or a layer next to it, which takes its place. */
export function RepeatContentField(props: {
  node: Extract<Node, { type: "repeat" }>;
  siblings: Node[];
  onPick(layerId: string): void;
}) {
  const { t } = useI18n();
  const label = (n: Node) => n.name || t(`node.${n.type}`);
  const { child } = props.node;
  return (
    <SelectField
      label={t("editor.repeatContent")}
      value={child.id}
      options={[child, ...props.siblings].map((n) => ({ value: n.id, label: label(n) }))}
      onChange={(id) => id !== child.id && props.onPick(id)}
    />
  );
}
