/**
 * Schema v7: the {{t:key}} translation table gives way to text variables.
 * Each row becomes a variable with the row's text in every language, every
 * {{t:key}} in the document becomes {{project.key}}, and the table goes
 * unless a deck still reads its rows.
 */
type Json = Record<string, unknown>;

const isObject = (v: unknown): v is Json => typeof v === "object" && v !== null;
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

const PLACEHOLDER = /\{\{\s*t:\s*([^{}]+?)\s*\}\}/g;

/** A variable name that is not taken yet: the key, else the key with a number. */
function freeName(key: string, taken: Json): string {
  let name = key;
  for (let n = 2; name in taken; n++) name = `${key}_${n}`;
  return name;
}

/** Turns the table's rows into text variables; returns key → variable name. */
function rowsToVariables(table: Json, variables: Json): Map<string, string> {
  const names = new Map<string, string>();
  const columns = list(table.columns).filter(isObject);
  const text = columns.find((c) => c.translatable === true && c.id !== table.key);
  for (const row of list(table.rows).filter(isObject)) {
    const cells = isObject(row.cells) ? row.cells : {};
    const key = cells[String(table.key)];
    if (typeof key !== "string" || key.trim() === "" || names.has(key)) continue;
    const name = freeName(key.trim(), variables);
    variables[name] = { type: "text", value: text ? (cells[String(text.id)] ?? "") : "" };
    names.set(key, name);
  }
  return names;
}

const variableOf = (key: string, names: ReadonlyMap<string, string>) =>
  `project.${names.get(key.trim()) ?? key.trim()}`;

/** Replaces every {{t:key}}, in strings and as rich text runs, anywhere in a JSON value. */
function rewrite(value: unknown, names: ReadonlyMap<string, string>): unknown {
  if (typeof value === "string")
    return value.replace(PLACEHOLDER, (_, key: string) => `{{${variableOf(key, names)}}}`);
  if (Array.isArray(value)) return value.map((v) => rewrite(v, names));
  if (!isObject(value)) return value;
  if (value.t === "translation" && typeof value.key === "string")
    return { t: "field", name: variableOf(value.key, names) };
  return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, rewrite(v, names)]));
}

export function captionsToVariables(doc: Json): Json {
  const { translationTable: id, ...rest } = doc;
  const tables = list(rest.tables).filter(isObject);
  const table = tables.find((t) => t.id === id);
  const variables: Json = { ...(isObject(rest.variables) ? rest.variables : {}) };
  const names = table ? rowsToVariables(table, variables) : new Map<string, string>();
  const used = list(rest.decks).some((d) => isObject(d) && d.table === id);
  const kept = table && !used ? tables.filter((t) => t !== table) : tables;
  return rewrite({ ...rest, tables: kept, variables }, names) as Json;
}
