import type { Node } from "@ttb/core";
import { useI18n } from "../../i18n/useI18n";
import { CheckField, NumberField, Section, SelectField, TextField } from "../fields";
import { isBoxNode } from "../canvas/geometry";
import { EffectsSection } from "./EffectsSection";
import { HtmlSection } from "./HtmlSection";
import { TextSection } from "./TextSection";
import type { Setter } from "./types";

type NodeOf<T extends Node["type"]> = Extract<Node, { type: T }>;

export function SizeFields({ node, set }: { node: Node; set: Setter }) {
  if (isBoxNode(node)) {
    return (
      <div className="f-pair">
        <NumberField
          label="W"
          short="W"
          unit="mm"
          value={node.w}
          min={0.1}
          onChange={(v) => v > 0 && set("w", v)}
        />
        <NumberField
          label="H"
          short="H"
          unit="mm"
          value={node.h}
          min={0.1}
          onChange={(v) => v > 0 && set("h", v)}
        />
      </div>
    );
  }
  if (node.type === "text") {
    return (
      <div className="f-pair">
        <NumberField
          label="W"
          short="W"
          unit="mm"
          value={node.box.w}
          min={0.1}
          onChange={(v) => v > 0 && set("box.w", v)}
        />
        <NumberField
          label="H"
          short="H"
          unit="mm"
          value={node.box.h}
          min={0.1}
          onChange={(v) => v > 0 && set("box.h", v)}
        />
      </div>
    );
  }
  return null;
}

function ImageSection({ node: n, set }: { node: NodeOf<"image">; set: Setter }) {
  const { t } = useI18n();
  return (
    <Section title={t("node.image")}>
      <SelectField
        label={t("editor.fit")}
        value={n.fit}
        options={(["cover", "contain", "fill"] as const).map((v) => ({
          value: v,
          label: t(`fit.${v}`),
        }))}
        onChange={(v) => set("fit", v)}
      />
    </Section>
  );
}

function RepeatSection({ node: n, set }: { node: NodeOf<"repeat">; set: Setter }) {
  const { t } = useI18n();
  return (
    <Section title={t("node.repeat")}>
      <NumberField
        label={t("editor.count")}
        step={1}
        min={0}
        value={n.count}
        onChange={(v) => set("count", Math.max(0, Math.round(v)))}
      />
      <TextField
        label={t("editor.countFrom")}
        value={n.bind.count?.kind === "template" ? n.bind.count.template : ""}
        onChange={(v) => set("bind.count", v ? { kind: "template", template: v } : undefined)}
      />
      <SelectField
        label={t("editor.layout")}
        value={n.layout}
        options={(["row", "column", "arc", "ring"] as const).map((v) => ({
          value: v,
          label: t(`layout.${v}`),
        }))}
        onChange={(v) => set("layout", v)}
      />
      {n.layout === "ring" ? (
        <NumberField
          label={t("editor.ringRadius")}
          unit="mm"
          min={0}
          value={n.radius ?? 0}
          onChange={(v) => set("radius", v > 0 ? v : undefined)}
        />
      ) : (
        <NumberField
          label={t("editor.spacing")}
          unit="mm"
          value={n.spacing}
          onChange={(v) => set("spacing", v)}
        />
      )}
      <TextField
        label={t("editor.items")}
        value={n.items ?? ""}
        onChange={(v) => set("items", v || undefined)}
      />
    </Section>
  );
}

function GearSection({ node: n, set }: { node: NodeOf<"gear">; set: Setter }) {
  const { t } = useI18n();
  return (
    <Section title={t("node.gear")}>
      <NumberField
        label={t("editor.teeth")}
        step={1}
        min={3}
        value={n.teeth}
        onChange={(v) => set("teeth", Math.max(3, Math.round(v)))}
      />
      <div className="f-pair">
        <NumberField
          label="R"
          unit="mm"
          value={n.outerR}
          min={1}
          onChange={(v) => v > 0 && set("outerR", v)}
        />
        <NumberField
          label="r"
          unit="mm"
          value={n.innerR}
          min={1}
          onChange={(v) => v > 0 && set("innerR", v)}
        />
      </div>
    </Section>
  );
}

function GridSection({ node: n, set }: { node: NodeOf<"grid">; set: Setter }) {
  const { t } = useI18n();
  return (
    <Section title={t("node.grid")}>
      <SelectField
        label={t("editor.gridKind")}
        value={n.kind}
        options={[
          { value: "square", label: t("grid.square") },
          { value: "hex", label: t("grid.hex") },
        ]}
        onChange={(v) => set("kind", v)}
      />
      <div className="f-pair">
        <NumberField
          label={t("editor.cols")}
          step={1}
          min={1}
          value={n.cols}
          onChange={(v) => set("cols", Math.max(1, Math.round(v)))}
        />
        <NumberField
          label={t("editor.rows")}
          step={1}
          min={1}
          value={n.rows}
          onChange={(v) => set("rows", Math.max(1, Math.round(v)))}
        />
      </div>
      <NumberField
        label={t("editor.cell")}
        unit="mm"
        value={n.cell}
        min={1}
        onChange={(v) => v > 0 && set("cell", v)}
      />
      <CheckField
        label={t("editor.numbering")}
        checked={n.labels !== "none"}
        onChange={(v) => set("labels", v ? "colrow" : "none")}
      />
    </Section>
  );
}

/** Sections that only apply to one node type. */
export function TypeSections({ node, set }: { node: Node; set: Setter }) {
  switch (node.type) {
    case "text":
      return <TextSection node={node} set={set} />;
    case "image":
      return <ImageSection node={node} set={set} />;
    case "repeat":
      return <RepeatSection node={node} set={set} />;
    case "gear":
      return <GearSection node={node} set={set} />;
    case "grid":
      return <GridSection node={node} set={set} />;
    case "html":
      return <HtmlSection node={node} set={set} />;
    default:
      return null;
  }
}

export { EffectsSection };
