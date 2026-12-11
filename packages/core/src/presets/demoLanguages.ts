import type { Table, Variable } from "../model/data";
import type { Project } from "../model/project";
import { DEMO_TEXT } from "./demoText";
import { type ContentLang, HERO_TEXT, STARTER_TEXT } from "./presetText";

const LANGS: readonly ContentLang[] = ["ru", "en"];

/** Fixed captions the demo's cards show through text variables: name → text, per language. */
const PHRASES = (lang: ContentLang) => ({
  title: DEMO_TEXT[lang].back.title,
  quest: DEMO_TEXT[lang].quests.kind,
  reward: DEMO_TEXT[lang].quests.reward,
  xp: DEMO_TEXT[lang].sheets.xp,
  health: DEMO_TEXT[lang].sheets.fields.Health,
  mana: DEMO_TEXT[lang].sheets.fields.Mana,
  speed: DEMO_TEXT[lang].sheets.fields.Speed,
  hint: HERO_TEXT[lang].hint,
});

export type DemoPhrase = keyof ReturnType<typeof PHRASES>;

/** The {{name}} placeholder of one of the demo's captions. */
export const phrase = (key: DemoPhrase) => `{{${key}}}`;

/** One column's text in every language, row by row in table order. */
type ColumnTexts = (lang: ContentLang) => readonly string[];

/** Which columns of which demo table are translated, found by their names in `lang`. */
function translatedColumns(lang: ContentLang): [table: string, column: string, ColumnTexts][] {
  const t = DEMO_TEXT[lang];
  const starter = STARTER_TEXT[lang].columns;
  const sheet = t.sheets.fields;
  return [
    [t.spells, starter.name, (l) => STARTER_TEXT[l].rows.map((r) => r[0])],
    [t.spells, starter.text, (l) => STARTER_TEXT[l].rows.map((r) => r[2])],
    [t.quests.name, t.quests.columns.name, (l) => DEMO_TEXT[l].quests.rows.map((r) => r[0])],
    [t.quests.name, t.quests.columns.text, (l) => DEMO_TEXT[l].quests.rows.map((r) => r[2])],
    [t.heroes, HERO_TEXT[lang].columns.name, (l) => HERO_TEXT[l].heroes.map((r) => r[0])],
    [t.sheets.name, sheet.Name, (l) => DEMO_TEXT[l].sheets.rows.map((r) => r[0])],
    [t.sheets.name, sheet.Class, (l) => DEMO_TEXT[l].sheets.rows.map((r) => r[1])],
    [t.sheets.name, sheet.Abilities, (l) => DEMO_TEXT[l].sheets.rows.map((r) => r[5])],
    [
      t.resources.name,
      t.resources.columns.name,
      (l) => DEMO_TEXT[l].resources.rows.map((r) => r[0]),
    ],
  ];
}

/** Makes the column translatable and fills every row with its text in each language. */
function translateColumn(table: Table, name: string, texts: ColumnTexts): void {
  const column = table.columns.find((c) => c.name === name);
  if (!column) return;
  column.translatable = true;
  table.rows.forEach((row, i) => {
    row.cells[column.id] = Object.fromEntries(LANGS.map((l) => [l, texts(l)[i] ?? ""]));
  });
}

/** One text variable per caption, with its text in each language. */
function addPhrases(project: Project): void {
  const byLang = LANGS.map((l) => [l, PHRASES(l)] as const);
  for (const key of Object.keys(PHRASES("en")) as DemoPhrase[]) {
    const value = Object.fromEntries(byLang.map(([l, p]) => [l, p[key]]));
    const variable: Variable = { type: "text", value, folder: undefined };
    project.variables[key] = variable;
  }
}

/**
 * Makes the demo bilingual: Russian and English with `lang` as the default,
 * card texts in translatable columns and fixed captions in text variables.
 * Switching the language then shows every card translated. Mutates the project.
 */
export function addDemoTranslations(project: Project, lang: ContentLang): void {
  project.locales = [lang, ...LANGS.filter((l) => l !== lang)];
  project.defaultLocale = lang;
  for (const [tableName, column, texts] of translatedColumns(lang)) {
    const table = project.tables.find((t) => t.name === tableName);
    if (table) translateColumn(table, column, texts);
  }
  addPhrases(project);
}
