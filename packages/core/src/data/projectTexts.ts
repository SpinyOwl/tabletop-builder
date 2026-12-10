import type { Localized } from "../model/common";
import type { Table } from "../model/data";
import type { Project } from "../model/project";
import { formatCsv, parseCsv } from "../file/csv";
import { isBlank } from "../locale/localize";
import { languageValues, setCell } from "./tableEdits";

/**
 * Every translatable text of a project in one list, for the Translations tab
 * and a whole-project translator CSV: translatable table cells (the
 * translation table included), text variables and keyword reminders.
 */

/** Where a project text lives. */
export type TextPlace =
  | { kind: "cell"; table: string; row: string; column: string }
  | { kind: "variable"; name: string }
  | { kind: "keyword"; name: string };

export interface ProjectText {
  /** Stable key, also the first CSV column: cell:t:r:c, var:name or keyword:name. */
  key: string;
  place: TextPlace;
  /** Human-readable place, e.g. "Cards › Fireball › Text". */
  label: string;
  /** Own text per project language, "" when missing; no fallback. */
  values: Record<string, string>;
}

const KEY_HEADER = "key";
const LABEL_HEADER = "where";

export function textKey(place: TextPlace): string {
  if (place.kind === "cell") return `cell:${place.table}:${place.row}:${place.column}`;
  return `${place.kind === "variable" ? "var" : "keyword"}:${place.name}`;
}

/** Own text of a value in `locale`; a plain value counts as the default language. */
function ownText(value: Localized | undefined, locale: string, plainLocale: string): string {
  const text = languageValues(value, plainLocale)[locale];
  return isBlank(text) ? "" : String(text);
}

function textOf(
  project: Project,
  place: TextPlace,
  label: string,
  value: Localized | undefined,
): ProjectText {
  const values = Object.fromEntries(
    project.locales.map((l) => [l, ownText(value, l, project.defaultLocale)]),
  );
  return { key: textKey(place), place, label, values };
}

/** A row's name: its key cell, else its first cell, else its number. */
function rowLabel(table: Table, index: number, project: Project): string {
  const column = table.key ?? table.columns[0]?.id;
  const key = column === undefined ? undefined : table.rows[index]?.cells[column];
  const text = ownText(key, project.defaultLocale, project.defaultLocale);
  return text || `#${index + 1}`;
}

function cellTexts(project: Project, table: Table): ProjectText[] {
  const columns = table.columns.filter((c) => c.translatable);
  return table.rows.flatMap((row, index) =>
    columns.map((column) =>
      textOf(
        project,
        { kind: "cell", table: table.id, row: row.id, column: column.id },
        `${table.name} › ${rowLabel(table, index, project)} › ${column.name}`,
        row.cells[column.id],
      ),
    ),
  );
}

export function projectTexts(project: Project): ProjectText[] {
  const variables = Object.entries(project.variables)
    .filter(([, v]) => v.type === "text")
    .map(([name, v]) => textOf(project, { kind: "variable", name }, name, v.value));
  const keywords = project.keywords.map((k) =>
    textOf(project, { kind: "keyword", name: k.name }, k.name, k.reminder),
  );
  return [...project.tables.flatMap((t) => cellTexts(project, t)), ...variables, ...keywords];
}

function withText(value: Localized | undefined, locale: string, text: string, plain: string) {
  return { ...languageValues(value, plain), [locale]: text };
}

/** Writes one language of a project text in place (fits an immer recipe). */
export function setProjectText(project: Project, place: TextPlace, locale: string, text: string) {
  const plain = project.defaultLocale;
  if (place.kind === "cell") {
    const table = project.tables.find((t) => t.id === place.table);
    if (table) setCell(table, place.row, place.column, text, { locale, plainLocale: plain });
    return;
  }
  if (place.kind === "variable") {
    const variable = project.variables[place.name];
    if (variable) variable.value = withText(variable.value, locale, text, plain);
    return;
  }
  const keyword = project.keywords.find((k) => k.name === place.name);
  if (keyword) keyword.reminder = withText(keyword.reminder, locale, text, plain);
}

/** A CSV of every project text: key, where, then one column per project language. */
export function projectTextsCsv(project: Project): string {
  const head = [KEY_HEADER, LABEL_HEADER, ...project.locales];
  const records = projectTexts(project).map((t) => [
    t.key,
    t.label,
    ...project.locales.map((l) => t.values[l] ?? ""),
  ]);
  return formatCsv([head, ...records]);
}

export interface ProjectTextsImport {
  /** Texts changed. */
  written: number;
  /** Records whose key matches no project text. */
  unknown: number;
}

/**
 * Reads a whole-project CSV back. Language columns the project has are
 * written; empty fields and unchanged texts are skipped.
 */
export function applyProjectTextsCsv(project: Project, text: string): ProjectTextsImport {
  const [head = [], ...records] = parseCsv(text);
  const keyIndex = head.indexOf(KEY_HEADER);
  const columns = project.locales
    .map((locale) => ({ locale, index: head.indexOf(locale) }))
    .filter((c) => c.index >= 0);
  const texts = new Map(projectTexts(project).map((t) => [t.key, t]));
  const result: ProjectTextsImport = { written: 0, unknown: 0 };
  for (const record of records) {
    const known = texts.get(record[keyIndex] ?? "");
    if (!known) {
      result.unknown++;
      continue;
    }
    for (const { locale, index } of columns) {
      const value = record[index];
      if (isBlank(value) || value === known.values[locale]) continue;
      setProjectText(project, known.place, locale, value);
      result.written++;
    }
  }
  return result;
}
