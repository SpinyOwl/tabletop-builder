import { findParent, type GroupNode, type Node } from "@ttb/core";
import { useI18n } from "../../i18n/useI18n";
import { getPath, swapRepeatChild } from "../commands";
import { layerLabel, nodeTypeLabel } from "../nodeLabel";
import {
  CheckField,
  ColorField,
  ColorInput,
  NumberField,
  Row,
  Section,
  SelectField,
  TextField,
} from "../fields";
import { DataSection, type BindingSetter } from "../data/DataSection";
import type { DataSources } from "../data/useDataFields";
import { RepeatContentSection } from "./RepeatContentSection";
import { TextPathSection } from "./TextLinkFields";
import { EffectsSection, SizeFields, TypeSections } from "./TypeSections";
import type { Setter } from "./types";

const EXPORT_FLAGS = ["print", "digital", "guide", "lowInk"] as const;

/** Value of a path shared by all nodes, or undefined when they differ. */
type Common = (path: string) => unknown;

function commonOf(nodes: Node[]): Common {
  return (path) => {
    const v = getPath(nodes[0]!, path);
    return nodes.every((x) => getPath(x, path) === v) ? v : undefined;
  };
}

interface SectionProps {
  nodes: Node[];
  common: Common;
  set: Setter;
}

function TransformSection({ nodes, common, set }: SectionProps) {
  const { t } = useI18n();
  const n = nodes[0]!;
  const multi = nodes.length > 1;
  const hasStyle = nodes.every((x) => "style" in x);
  return (
    <Section title={multi ? t("editor.selected", { count: nodes.length }) : nodeTypeLabel(n, t)}>
      {!multi && (
        <TextField
          label={t("common.name")}
          value={n.name ?? ""}
          onChange={(v) => set("name", v || undefined)}
        />
      )}
      <div className="f-pair">
        <NumberField
          label="X"
          short="X"
          unit="mm"
          value={common("transform.x") as number | undefined}
          onChange={(v) => set("transform.x", v)}
        />
        <NumberField
          label="Y"
          short="Y"
          unit="mm"
          value={common("transform.y") as number | undefined}
          onChange={(v) => set("transform.y", v)}
        />
      </div>
      {!multi && <SizeFields node={n} set={set} />}
      <div className="f-pair">
        <NumberField
          label={t("editor.rotate")}
          short="∠"
          unit="°"
          step={1}
          value={common("transform.rotate") as number | undefined}
          onChange={(v) => set("transform.rotate", v)}
        />
        <NumberField
          label={t("editor.opacity")}
          short="%"
          unit={t("editor.opacityUnit")}
          step={5}
          min={0}
          max={100}
          value={
            hasStyle ? ((common("style.opacity") as number | undefined) ?? 1) * 100 : undefined
          }
          onChange={(v) => hasStyle && set("style.opacity", Math.min(1, Math.max(0, v / 100)))}
        />
      </div>
    </Section>
  );
}

function StyleSection({ nodes, common, set }: SectionProps) {
  const { t } = useI18n();
  const n = nodes[0]!;
  return (
    <Section title={t("editor.style")}>
      <ColorField
        label={t("editor.fill")}
        value={common("style.fill") as string | undefined}
        onChange={(v) => set("style.fill", v)}
      />
      <Row label={t("editor.stroke")}>
        <span className="f-pair wide-first">
          <ColorInput
            label={t("editor.stroke")}
            value={common("style.stroke") as string | undefined}
            onChange={(v) => set("style.stroke", v)}
          />
          <NumberField
            label={t("editor.strokeWidth")}
            bare
            unit="mm"
            step={0.1}
            min={0}
            value={common("style.strokeWidth") as number | undefined}
            placeholder="0.25"
            onChange={(v) => set("style.strokeWidth", Math.max(0, v))}
          />
        </span>
      </Row>
      <div className="f-pair">
        {n.type === "rect" && (
          <NumberField
            label={t("editor.radius")}
            unit="mm"
            min={0}
            value={common("style.radius") as number | undefined}
            placeholder="0"
            onChange={(v) => set("style.radius", Math.max(0, v))}
          />
        )}
      </div>
    </Section>
  );
}

function MaskSection({ node: n, siblings, set }: { node: Node; siblings: Node[]; set: Setter }) {
  const { t } = useI18n();
  const shape = siblings.find((s) => s.id === n.mask);
  return (
    <Section
      title={t("editor.mask")}
      defaultOpen={!!shape}
      summary={shape ? layerLabel(shape, t) : t("common.none")}
    >
      <SelectField
        label={t("editor.maskShape")}
        value={n.mask ?? ""}
        options={[
          { value: "", label: "—" },
          ...siblings.map((s) => ({ value: s.id, label: layerLabel(s, t) })),
        ]}
        onChange={(v) => set("mask", v || undefined)}
      />
      {n.mask && (
        <SelectField
          label={t("editor.maskMode")}
          value={n.maskMode}
          options={[
            { value: "alpha", label: t("mask.alpha") },
            { value: "subtract", label: t("mask.subtract") },
          ]}
          onChange={(v) => set("maskMode", v)}
        />
      )}
    </Section>
  );
}

function ExportSection({ common, set }: Omit<SectionProps, "nodes">) {
  const { t } = useI18n();
  const on = EXPORT_FLAGS.filter((k) => common(`export.${k}`));
  return (
    <Section
      title={t("editor.export")}
      defaultOpen={false}
      summary={on.length ? on.map((k) => t(`flag.${k}`)).join(", ") : t("common.none")}
    >
      <div className="f-checks">
        {EXPORT_FLAGS.map((k) => (
          <CheckField
            key={k}
            label={t(`flag.${k}`)}
            checked={!!common(`export.${k}`)}
            onChange={(v) => set(`export.${k}`, v)}
          />
        ))}
      </div>
    </Section>
  );
}

interface Props {
  root: GroupNode;
  nodes: Node[];
  set: Setter;
  sources: DataSources;
  bind: BindingSetter;
  /**
   * Structural edit of the side's root, as one undo step; absent while edits
   * go to a variant's or card's differences, which can't store such moves.
   */
  editSide?: ((recipe: (root: GroupNode) => void) => void) | undefined;
}

/** Which layer a repeat copies, offered when the edit target can store the swap. */
function RepeatContent({
  node,
  siblings,
  editSide,
}: Pick<Props, "editSide"> & {
  node: Node;
  siblings: Node[];
}) {
  if (node.type !== "repeat" || !editSide || siblings.length === 0) return null;
  return (
    <RepeatContentSection
      node={node}
      siblings={siblings}
      onPick={(layerId) => editSide((r) => swapRepeatChild(r, node.id, layerId))}
    />
  );
}

export function NodeInspector({ root, nodes, set, sources, bind, editSide }: Props) {
  const n = nodes[0]!;
  const single = nodes.length === 1;
  const common = commonOf(nodes);
  const siblings = findParent(root, n.id)?.parent.children.filter((s) => s.id !== n.id) ?? [];
  const paths = siblings.filter((s) => s.type === "path");
  return (
    <div className="inspector">
      <TransformSection nodes={nodes} common={common} set={set} />
      {nodes.every((x) => "style" in x) && <StyleSection nodes={nodes} common={common} set={set} />}
      {single && <TypeSections node={n} set={set} />}
      {single && <RepeatContent node={n} siblings={siblings} editSide={editSide} />}
      {single && <DataSection node={n} sources={sources} bind={bind} />}
      {single && n.type === "text" && paths.length > 0 && (
        <TextPathSection node={n} paths={paths} set={set} />
      )}
      {single && siblings.length > 0 && <MaskSection node={n} siblings={siblings} set={set} />}
      {single && <EffectsSection node={n} set={set} />}
      <ExportSection common={common} set={set} />
    </div>
  );
}
