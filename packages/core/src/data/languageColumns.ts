import type { Column, Table } from "../model/data";
import type { Project } from "../model/project";
import { walk } from "../model/tree";

/** True when a map grid reads its cells from the table: its texts are codes, not prose. */
export function isMapCellsTable(project: Project, tableId: string): boolean {
  let found = false;
  for (const component of project.components) {
    for (const side of [component.face, component.back]) {
      if (!side || found) continue;
      walk(side, (node) => {
        if (node.type === "grid" && node.cellsTable === tableId) found = true;
        return !found;
      });
    }
  }
  return found;
}

/** Columns a deck reads as names rather than prose: the variant picker. */
function deckNameColumns(project: Project, tableId: string): Set<string> {
  const ids = project.decks
    .filter((d) => d.table === tableId)
    .map((d) => d.templateColumn)
    .filter((id): id is string => id !== undefined);
  return new Set(ids);
}

/**
 * Text columns of a table that show the same text in every language although
 * they could be translated. Leaves out keys, deck variant columns and map cells.
 */
export function untranslatedTextColumns(project: Project, table: Table): Column[] {
  if (project.locales.length < 2 || isMapCellsTable(project, table.id)) return [];
  const names = deckNameColumns(project, table.id);
  return table.columns.filter(
    (c) => c.type === "text" && !c.translatable && c.id !== table.key && !names.has(c.id),
  );
}
