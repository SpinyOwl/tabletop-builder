import type { Deck } from "../model/data";
import { newId } from "../model/factory";
import type { Node } from "../model/node";
import type { Project } from "../model/project";
import { parseRichText } from "../model/richtext";
import { copiesColumn, nameColumn } from "../data/rowName";
import { type ContentLang, localizeTemplate } from "./presetText";
import { findTemplatePreset } from "./templates";

/** Points the preset's {{Name}} label at the table's name column. */
function relabel(nodes: Node[], field: string): void {
  for (const node of nodes) {
    if (node.type === "text" && node.name === "Name") node.content = parseRichText(`{{${field}}}`);
  }
}

/**
 * A token set is a deck whose template is a token: adds a round token
 * template labelled from the table's name column and a deck over the table
 * (copies from a Count/Копии column when there is one). Mutates the project.
 */
export function addTokenSet(
  project: Project,
  tableId: string,
  name: string,
  lang: ContentLang = "en",
): Deck | undefined {
  const table = project.tables.find((t) => t.id === tableId);
  if (!table) return undefined;
  const template = findTemplatePreset("token")!.build();
  const label = nameColumn(table);
  if (label) relabel(template.face.children, label.name);
  localizeTemplate(template, lang);
  template.name = name;
  project.templates.push(template);
  const deck: Deck = {
    id: newId("d"),
    name,
    template: template.id,
    table: table.id,
    countColumn: copiesColumn(table)?.id,
    overrides: {},
  };
  project.decks.push(deck);
  return deck;
}
