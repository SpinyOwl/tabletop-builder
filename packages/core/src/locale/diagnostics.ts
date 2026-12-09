import type { Table } from "../model/data";
import type { Project } from "../model/project";
import { brokenReferences, type BrokenReference } from "../tree/references";
import { isBlank } from "./localize";

/**
 * A problem shown before export and by the CLI. More kinds (text overflow,
 * missing assets) are added by the stages that can detect them.
 */
export type Diagnostic =
  | { kind: "untranslated"; table: string; row: string; column: string; locale: string }
  | { kind: "nameClash"; name: string; table: string }
  | BrokenReference;

function untranslatedIn(table: Table, locales: string[]): Diagnostic[] {
  const out: Diagnostic[] = [];
  for (const column of table.columns.filter((c) => c.translatable)) {
    for (const row of table.rows) {
      const cell = row.cells[column.id];
      const values = cell !== null && typeof cell === "object" ? cell : {};
      for (const locale of locales.filter((l) => isBlank(values[l]))) {
        out.push({ kind: "untranslated", table: table.id, row: row.id, column: column.id, locale });
      }
    }
  }
  return out;
}

/** Every translatable cell with no text in some project language. */
export function untranslatedCells(project: Project): Diagnostic[] {
  return project.tables.flatMap((t) => untranslatedIn(t, project.locales));
}

/** Project variables shadowed by a column of the same name ({{x}} picks the column). */
export function nameClashes(project: Project): Diagnostic[] {
  const names = new Set(Object.keys(project.variables));
  return project.tables.flatMap((t) =>
    t.columns
      .filter((c) => names.has(c.name))
      .map((c): Diagnostic => ({ kind: "nameClash", name: c.name, table: t.id })),
  );
}

export function projectDiagnostics(project: Project): Diagnostic[] {
  return [...brokenReferences(project), ...untranslatedCells(project), ...nameClashes(project)];
}
