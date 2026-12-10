import type { Table } from "../model/data";
import type { Project } from "../model/project";
import { cellValue, type LocaleRequest, type Resolved } from "../locale/localize";

/** A table by id, else by name. */
export function findTable(project: Project, ref: string): Table | undefined {
  return project.tables.find((t) => t.id === ref) ?? project.tables.find((t) => t.name === ref);
}

/** A column by id, else by name. */
function findColumn(table: Table, ref: string) {
  return table.columns.find((c) => c.id === ref) ?? table.columns.find((c) => c.name === ref);
}

/**
 * The "lookup" binding: the row of a lookup table whose key column equals
 * `key` (compared as text), then one of its columns. Undefined when anything is missing.
 */
export function lookupValue(
  project: Project,
  binding: { table: string; column: string },
  key: string,
  req: LocaleRequest,
): Resolved | undefined {
  const table = findTable(project, binding.table);
  const keyColumn = table && table.key !== undefined ? findColumn(table, table.key) : undefined;
  const column = table && findColumn(table, binding.column);
  if (!table || !keyColumn || !column) return undefined;
  const row = table.rows.find((r) => cellValue(r, keyColumn, req).value?.toString() === key);
  return row && cellValue(row, column, req);
}
