import { CELLS_COLUMNS } from "../grid/cellsTable";
import type { Table } from "../model/data";
import type { Project } from "../model/project";
import { findComponent } from "./variants";
import { isMapCellsTable } from "./languageColumns";

/** Column names match as the map does: ignoring case and spaces. */
const sameName = (a: string, b: string) =>
  a.replace(/\s+/g, "").toLowerCase() === b.replace(/\s+/g, "").toLowerCase();

/** Names a deck's variant column can hold: its template and the template's variants. */
function variantNames(project: Project, table: Table, columnId: string): string[] {
  return project.decks
    .filter((deck) => deck.table === table.id && deck.templateColumn === columnId)
    .flatMap((deck) => {
      const template = findComponent(project, deck.template);
      if (!template) return [];
      const isVariant = (ref?: string) => ref === template.id || ref === template.name;
      const variants = project.components.filter((c) => isVariant(c.extends));
      return [template.name, ...variants.map((c) => c.name)];
    });
}

/**
 * Values a column is meant to hold, from what reads it: component names for a
 * deck's variant column, terrain names for a map's terrain column; else none.
 */
export function suggestedValues(project: Project, table: Table, columnId: string): string[] {
  const column = table.columns.find((c) => c.id === columnId);
  if (!column) return [];
  const terrains =
    sameName(column.name, CELLS_COLUMNS.terrain) && isMapCellsTable(project, table.id)
      ? project.terrains.map((t) => t.name)
      : [];
  return [...new Set([...variantNames(project, table, columnId), ...terrains])];
}
