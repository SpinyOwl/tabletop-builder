import { useNavigate } from "react-router";
import { useStore } from "zustand";
import { addCellsTable, type GridNode } from "@ttb/core";
import { useI18n } from "../../i18n/useI18n";
import { useProjectStore } from "../../state/context";
import { Section, SelectField } from "../fields";
import type { Setter } from "./types";

/** Links the grid to a table that holds its cells, or moves the painted map into a new one. */
export function CellsTableSection({ node, set }: { node: GridNode; set: Setter }) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const store = useProjectStore();
  const projectId = useStore(store, (s) => s.project!.id);
  const tables = useStore(store, (s) => s.project!.tables);
  const linked = tables.find((x) => x.id === node.cellsTable);
  const options = [
    { value: "", label: t("cellsTable.none") },
    ...tables.map((x) => ({ value: x.id, label: x.name })),
  ];
  const create = () => {
    const { begin, update, commit } = store.getState();
    let id = "";
    begin();
    update(
      (d) =>
        void (id = addCellsTable(
          d,
          node,
          t("cellsTable.name", { name: node.name ?? t("node.grid") }),
        ).id),
    );
    set("cellsTable", id);
    commit();
  };
  return (
    <Section title={t("cellsTable.title")}>
      <SelectField
        label={t("cellsTable.table")}
        value={linked?.id ?? ""}
        options={options}
        onChange={(v) => set("cellsTable", v || undefined)}
      />
      <div className="f-pair">
        {linked ? (
          <button
            type="button"
            className="btn small"
            onClick={() => void navigate(`/p/${projectId}/t/${linked.id}`)}
          >
            {t("cellsTable.open")}
          </button>
        ) : (
          <button type="button" className="btn small" onClick={create}>
            {t("cellsTable.create")}
          </button>
        )}
      </div>
      <p className="i-hint">{t("cellsTable.hint")}</p>
    </Section>
  );
}
