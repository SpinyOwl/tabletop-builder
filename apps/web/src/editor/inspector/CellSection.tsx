import { useStore } from "zustand";
import { cellKey, type GridNode } from "@ttb/core";
import { useI18n } from "../../i18n/useI18n";
import { useProjectStore } from "../../state/context";
import { CheckField, Section, SelectField, TextField } from "../fields";
import { useEditor } from "../editorStore";
import { cellName } from "../grid/readout";
import type { Setter } from "./types";

/** The cell picked with the label tool: its name, terrain and whether it exists. */
export function CellSection({ node, set }: { node: GridNode; set: Setter }) {
  const { t } = useI18n();
  const terrains = useStore(useProjectStore(), (s) => s.project!.terrains);
  const active = useEditor((s) => s.activeCell);
  if (active?.gridId !== node.id) return null;
  const key = cellKey(active);
  const cell = node.cells[key] ?? {};
  const setCell = (field: string, value: unknown) =>
    set(`cells.${key}.${field}`, value || undefined);
  const options = [
    { value: "", label: t("terrain.none") },
    ...terrains.map((x) => ({ value: x.id, label: x.name })),
  ];
  return (
    <Section title={t("cell.title", { name: cellName({ grid: node, cell: active }) })}>
      <TextField
        label={t("cell.label")}
        value={cell.label ?? ""}
        onChange={(v) => setCell("label", v)}
      />
      <SelectField
        label={t("cell.terrain")}
        value={cell.terrain ?? ""}
        options={options}
        onChange={(v) => setCell("terrain", v)}
      />
      <CheckField
        label={t("terrain.off")}
        checked={!!cell.off}
        onChange={(v) => setCell("off", v)}
      />
    </Section>
  );
}
