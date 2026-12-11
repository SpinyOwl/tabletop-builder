import { useStore } from "zustand";
import { cellKey, writeTableCell, type GridNode } from "@ttb/core";
import { useI18n } from "../../i18n/useI18n";
import { useProjectStore } from "../../state/context";
import { CheckField, Section, SelectField, TextField } from "../fields";
import { useEditor } from "../editorStore";
import { cellName } from "../grid/readout";
import type { Setter } from "./types";

/**
 * The cell picked with the label tool: its name, terrain and whether it
 * exists. `node` is the grid as drawn; on a grid linked to a table, the name
 * and terrain are written to the table.
 */
export function CellSection({ node, set }: { node: GridNode; set: Setter }) {
  const { t } = useI18n();
  const store = useProjectStore();
  const terrains = useStore(store, (s) => s.project!.terrains);
  const active = useEditor((s) => s.activeCell);
  if (active?.gridId !== node.id) return null;
  const key = cellKey(active);
  const cell = node.cells[key] ?? {};
  const setCell = (field: string, value: unknown) =>
    set(`cells.${key}.${field}`, value || undefined);
  const setText = (field: "label" | "terrain", value: string) => {
    if (node.cellsTable === undefined) return setCell(field, value);
    store.getState().update((d) => {
      const table = d.tables.find((x) => x.id === node.cellsTable);
      const terrain = d.terrains.find((x) => x.id === value) ?? null;
      const patch = field === "label" ? { label: value } : { terrain };
      if (table) writeTableCell(table, node, active, patch);
    });
  };
  const options = [
    { value: "", label: t("terrain.none") },
    ...terrains.map((x) => ({ value: x.id, label: x.name })),
  ];
  return (
    <Section title={t("cell.title", { name: cellName({ grid: node, cell: active }) })}>
      <TextField
        label={t("cell.label")}
        value={cell.label ?? ""}
        onChange={(v) => setText("label", v)}
      />
      <SelectField
        label={t("cell.terrain")}
        value={cell.terrain ?? ""}
        options={options}
        onChange={(v) => setText("terrain", v)}
      />
      <CheckField
        label={t("terrain.off")}
        checked={!!cell.off}
        onChange={(v) => setCell("off", v)}
      />
    </Section>
  );
}
