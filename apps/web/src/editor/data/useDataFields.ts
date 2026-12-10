import { useMemo } from "react";
import type { Project, Table } from "@ttb/core";
import type { ConditionField } from "../../ui/ConditionRow";

export interface DataSources {
  /** Columns of the decks' tables that use the component, then project variables. */
  fields: ConditionField[];
  /** Tables with a key column, for lookups. */
  lookups: Table[];
}

/** What a component's layers can read: its decks' columns, variables, lookup tables. */
export function useDataFields(project: Project, componentId: string): DataSources {
  return useMemo(() => {
    const tables = new Set(
      project.decks
        .filter((d) => d.template === componentId || d.templateColumn !== undefined)
        .map((d) => d.table),
    );
    const byName = new Map<string, ConditionField>();
    for (const table of project.tables.filter((t) => tables.has(t.id))) {
      for (const c of table.columns)
        byName.set(c.name, { name: c.name, numeric: c.type === "number" });
    }
    for (const [name, v] of Object.entries(project.variables)) {
      if (!byName.has(name)) byName.set(name, { name, numeric: v.type === "number" });
    }
    const lookups = project.tables.filter((t) => t.key !== undefined);
    return { fields: [...byName.values()], lookups };
  }, [project.decks, project.tables, project.variables, componentId]);
}
