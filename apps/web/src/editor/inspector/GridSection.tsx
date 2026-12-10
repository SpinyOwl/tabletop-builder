import type { GridNode } from "@ttb/core";
import { useI18n } from "../../i18n/useI18n";
import { NumberField, Section, SelectField } from "../fields";
import type { Setter } from "./types";

type Choice<K extends keyof GridNode> = readonly GridNode[K][];

const KINDS: Choice<"kind"> = ["square", "hex"];
const ORIENTATIONS: Choice<"orientation"> = ["pointy", "flat"];
const OFFSETS: Choice<"offset"> = ["odd", "even"];
const SHAPES: Choice<"shape"> = ["rect", "hexagon"];
const LABELS: Choice<"labels"> = ["none", "colrow", "a1", "axial"];

/** Select over one of the grid's enum fields; options are labelled `grid.<value>`. */
function GridChoice<K extends "kind" | "orientation" | "offset" | "shape" | "labels">(props: {
  node: GridNode;
  field: K;
  label: string;
  values: Choice<K>;
  set: Setter;
}) {
  const { t } = useI18n();
  return (
    <SelectField
      label={props.label}
      value={props.node[props.field] as string}
      options={props.values.map((v) => ({ value: v as string, label: t(`grid.${v}`) }))}
      onChange={(v) => props.set(props.field, v)}
    />
  );
}

const count = (v: number) => Math.max(1, Math.round(v));

export function GridSection({ node: n, set }: { node: GridNode; set: Setter }) {
  const { t } = useI18n();
  const hex = n.kind === "hex";
  return (
    <Section title={t("node.grid")}>
      <GridChoice node={n} field="kind" label={t("editor.gridKind")} values={KINDS} set={set} />
      {hex && (
        <GridChoice
          node={n}
          field="orientation"
          label={t("editor.gridOrientation")}
          values={ORIENTATIONS}
          set={set}
        />
      )}
      <div className="f-pair">
        <NumberField
          label={t("editor.cols")}
          step={1}
          min={1}
          value={n.cols}
          onChange={(v) => set("cols", count(v))}
        />
        <NumberField
          label={t("editor.rows")}
          step={1}
          min={1}
          value={n.rows}
          onChange={(v) => set("rows", count(v))}
        />
      </div>
      <NumberField
        label={t("editor.cell")}
        unit="mm"
        value={n.cell}
        min={1}
        onChange={(v) => v > 0 && set("cell", v)}
      />
      {hex && (
        <div className="f-pair">
          <GridChoice
            node={n}
            field="offset"
            label={t("editor.gridOffset")}
            values={OFFSETS}
            set={set}
          />
          <GridChoice
            node={n}
            field="shape"
            label={t("editor.gridShape")}
            values={SHAPES}
            set={set}
          />
        </div>
      )}
      <GridChoice
        node={n}
        field="labels"
        label={t("editor.cellLabels")}
        values={LABELS}
        set={set}
      />
    </Section>
  );
}
