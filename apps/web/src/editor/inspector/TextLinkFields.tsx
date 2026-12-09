import { useStore } from "zustand";
import { BUILTIN_ICONS, type Node, type TextNode } from "@ttb/core";
import { useI18n } from "../../i18n/useI18n";
import { useProjectStore } from "../../state/context";
import { Section, SelectField } from "../fields";
import type { Setter } from "./types";

const NONE = { value: "", label: "—" };

/** Codes of the project's own icons first, then the built-in set, without repeats. */
function useIconCodes(): string[] {
  const store = useProjectStore();
  const own = useStore(store, (s) => s.project?.icons);
  return [...new Set([...(own ?? []).map((i) => i.code), ...BUILTIN_ICONS.map((i) => i.code)])];
}

/** Appends an :icon: to the text content. */
export function IconInsertField({ node, set }: { node: TextNode; set: Setter }) {
  const { t } = useI18n();
  const codes = useIconCodes();
  return (
    <SelectField
      label={t("inspector.insertIcon")}
      value=""
      options={[NONE, ...codes.map((code) => ({ value: code, label: `:${code}:` }))]}
      onChange={(code) => code && set("content", [...node.content, { t: "icon", code }])}
    />
  );
}

/** Lays the text along a sibling path. */
export function TextPathSection({
  node,
  paths,
  set,
}: {
  node: TextNode;
  paths: Node[];
  set: Setter;
}) {
  const { t } = useI18n();
  return (
    <Section title={t("inspector.onPath")}>
      <SelectField
        label={t("inspector.pathShape")}
        value={node.onPath ?? ""}
        options={[NONE, ...paths.map((p) => ({ value: p.id, label: p.name || t("node.path") }))]}
        onChange={(v) => set("onPath", v || undefined)}
      />
    </Section>
  );
}
