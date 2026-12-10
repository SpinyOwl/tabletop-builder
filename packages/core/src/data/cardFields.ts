import type { Row, Table } from "../model/data";
import type { Project } from "../model/project";
import { cellValue, type LocaleRequest, type Resolved } from "../locale/localize";
import { projectVariable } from "../locale/variables";

/** Everything a card's {{fields}} can read: its row, its place in the deck, the language. */
export interface CardScope {
  project: Project;
  table?: Table | undefined;
  row?: Row | undefined;
  /** 1-based position of the card in the deck. */
  index: number;
  /** 1-based copy number of the row. */
  copy: number;
  /** Cards in the deck. */
  total: number;
  /** Render date, YYYY-MM-DD. */
  date: string;
  req: LocaleRequest;
}

/** Fields every card has, whatever its row: {{$index}} and so on. */
export const SYSTEM_FIELDS = ["$index", "$copy", "$total", "$date", "$locale"] as const;

const ROW_PREFIX = "row.";
const PROJECT_PREFIX = "project.";
const plain = (value: string | number): Resolved => ({ value, missing: false });

function systemField(scope: CardScope, name: string): Resolved | undefined {
  switch (name) {
    case "$index":
      return plain(scope.index);
    case "$copy":
      return plain(scope.copy);
    case "$total":
      return plain(scope.total);
    case "$date":
      return plain(scope.date);
    case "$locale":
      return plain(scope.req.locale);
    default:
      return undefined;
  }
}

/** A column of the card's row by name. */
export function rowField(scope: CardScope, name: string): Resolved | undefined {
  const column = scope.table?.columns.find((c) => c.name === name);
  return column && scope.row ? cellValue(scope.row, column, scope.req) : undefined;
}

/**
 * Value of {{name}} on a card. `$…` are system fields; `row.x` and `project.x`
 * pick one source; a bare name tries the row's column, then the project variable.
 * Per-card edits are node patches applied after binding, so they need no step here.
 */
export function cardField(scope: CardScope, name: string): Resolved | undefined {
  if (name.startsWith("$")) return systemField(scope, name);
  if (name.startsWith(ROW_PREFIX)) return rowField(scope, name.slice(ROW_PREFIX.length));
  if (name.startsWith(PROJECT_PREFIX)) return projectVariable(scope.project, name, scope.req);
  return rowField(scope, name) ?? projectVariable(scope.project, name, scope.req);
}

/** A resolved value as text; undefined when there is nothing to show. */
export function fieldText(resolved: Resolved | undefined): string | undefined {
  return resolved && resolved.value !== null ? String(resolved.value) : undefined;
}
