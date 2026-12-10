import { useState } from "react";
import type { Binding, Node } from "@ttb/core";
import { useI18n } from "../../i18n/useI18n";
import type { MessageKey } from "../../i18n/messages";
import { ConditionBuilder } from "../../ui/ConditionBuilder";
import { Section } from "../fields";
import { BindingFields } from "./BindingFields";
import { BINDING_KINDS, bindingOfKind, kindOf, type BindingKind } from "./bindingKind";
import type { DataSources } from "./useDataFields";

export type BindingSetter = (prop: string, binding: Binding | undefined) => void;

/** Node properties that can read data, by node type. */
const VALUE_PROPS: Partial<Record<Node["type"], string[]>> = {
  text: ["text"],
  image: ["asset"],
  rect: ["style.fill", "style.stroke"],
  ellipse: ["style.fill", "style.stroke"],
  path: ["style.fill", "style.stroke"],
};

const PROP_LABEL: Record<string, MessageKey> = {
  text: "data.prop.text",
  asset: "data.prop.asset",
  "style.fill": "data.prop.fill",
  "style.stroke": "data.prop.stroke",
};

interface Props {
  node: Node;
  sources: DataSources;
  bind: BindingSetter;
}

function PropertyBinding({ node, prop, sources, bind }: Props & { prop: string }) {
  const { t } = useI18n();
  const binding = node.bind[prop];
  // A template of one {{field}} reads as a column until the user picks "template".
  const [picked, setPicked] = useState<BindingKind>();
  const kind = binding ? (picked ?? kindOf(binding)) : "none";
  const choose = (next: BindingKind) => {
    setPicked(next);
    bind(prop, bindingOfKind(next, binding, sources));
  };
  return (
    <div className="bind-row" role="group" aria-label={t(PROP_LABEL[prop]!)}>
      <span className="f-label">{t(PROP_LABEL[prop]!)}</span>
      <select
        aria-label={t("data.kind")}
        value={kind}
        onChange={(e) => choose(e.target.value as BindingKind)}
      >
        {BINDING_KINDS.map((kind) => (
          <option key={kind} value={kind}>
            {t(`data.kind.${kind}`)}
          </option>
        ))}
      </select>
      {binding && (
        <BindingFields
          kind={kind}
          binding={binding}
          sources={sources}
          onChange={(next) => bind(prop, next)}
        />
      )}
    </div>
  );
}

/** Where the layer's properties come from on each card, and when it shows. */
export function DataSection({ node, sources, bind }: Props) {
  const { t } = useI18n();
  const props = VALUE_PROPS[node.type] ?? [];
  const bound = Object.keys(node.bind).length;
  const visible = node.bind.visible;
  return (
    <Section
      title={t("data.title")}
      defaultOpen={bound > 0}
      summary={bound ? t("data.bound", { count: bound }) : t("common.none")}
    >
      {props.map((prop) => (
        <PropertyBinding
          key={`${node.id}:${prop}`}
          node={node}
          prop={prop}
          sources={sources}
          bind={bind}
        />
      ))}
      <div className="bind-row">
        <span className="f-label">{t("data.visibleWhen")}</span>
        <ConditionBuilder
          value={visible?.kind === "when" || visible?.kind === "expr" ? visible : undefined}
          fields={sources.fields}
          onChange={(next) => bind("visible", next)}
        />
      </div>
    </Section>
  );
}
