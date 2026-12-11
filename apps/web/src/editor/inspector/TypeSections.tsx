import type { Node } from "@ttb/core";
import { useI18n } from "../../i18n/useI18n";
import { NumberField, Section, SelectField, TextField } from "../fields";
import { isBoxNode } from "../canvas/geometry";
import { EffectsSection } from "./EffectsSection";
import { MapSections } from "./MapSections";
import { SpaceSection } from "./SpaceSection";
import { TrackSection } from "./TrackSection";
import { HtmlSection } from "./HtmlSection";
import { RepeatContentField } from "./RepeatContentField";
import { TextSection } from "./TextSection";
import type { Setter } from "./types";

type NodeOf<T extends Node["type"]> = Extract<Node, { type: T }>;

/** Width and height of a node in millimetres, labelled «Ш»/«В» (W/H in English). */
function SizePair({ w, h, set }: { w: [string, number]; h: [string, number]; set: Setter }) {
  const { t } = useI18n();
  const field = (key: "w" | "h", [path, value]: [string, number]) => (
    <NumberField
      label={t(key === "w" ? "size.width" : "size.height")}
      short={t(`size.${key}`)}
      unit="mm"
      value={value}
      min={0.1}
      onChange={(v) => v > 0 && set(path, v)}
    />
  );
  return (
    <div className="f-pair">
      {field("w", w)}
      {field("h", h)}
    </div>
  );
}

export function SizeFields({ node, set }: { node: Node; set: Setter }) {
  if (isBoxNode(node)) return <SizePair w={["w", node.w]} h={["h", node.h]} set={set} />;
  if (node.type === "text") {
    return <SizePair w={["box.w", node.box.w]} h={["box.h", node.box.h]} set={set} />;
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

/** What a type section may need beyond the node: its neighbours and structural edits. */
export interface TypeSectionContext {
  /** Layers in the same group as the node. */
  siblings: Node[];
  /** Makes a sibling layer the content of the repeat `repeatId`. */
  swapRepeatChild(repeatId: string, layerId: string): void;
}

function RepeatSection({
  node: n,
  set,
  context,
}: {
  node: NodeOf<"repeat">;
  set: Setter;
  context: TypeSectionContext;
}) {
  const { t } = useI18n();
  return (
    <Section title={t("node.repeat")}>
      <RepeatContentField
        node={n}
        siblings={context.siblings}
        onPick={(id) => context.swapRepeatChild(n.id, id)}
      />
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

/** Sections that only apply to one node type. */
export function TypeSections({
  node,
  set,
  context,
}: {
  node: Node;
  set: Setter;
  context: TypeSectionContext;
}) {
  switch (node.type) {
    case "text":
      return <TextSection node={node} set={set} />;
    case "image":
      return <ImageSection node={node} set={set} />;
    case "repeat":
      return <RepeatSection node={node} set={set} context={context} />;
    case "gear":
      return <GearSection node={node} set={set} />;
    case "grid":
      return <MapSections node={node} set={set} />;
    case "track":
      return (
        <>
          <TrackSection node={node} set={set} />
          <SpaceSection node={node} set={set} />
        </>
      );
    case "html":
      return <HtmlSection node={node} set={set} />;
    default:
      return null;
  }
}

export { EffectsSection };
