import type { Deck, Table } from "../model/data";
import { newId } from "../model/factory";
import type { Project } from "../model/project";
import { addHtmlCard } from "./htmlCard";

/** Shared look of the samples, linked from each markup as styles/base.css. */
const BASE_CSS = `.frame {
  height: 100%;
  display: flex;
  flex-direction: column;
  gap: 2mm;
  padding: calc(var(--bleed) + var(--safe));
  background: #f6f1e7;
  color: #1b1b1f;
  font-family: "Noto Sans";
  font-size: 3.2mm;
  line-height: 1.35;
}
.title { margin: 0; font-family: "Noto Serif"; font-size: 5mm; font-weight: 700; }
.box { padding: 2mm; border-radius: 2mm; background: #fff; }
`;

const LINK = `<link rel="stylesheet" href="styles/base.css">`;

/** Cost as pips (data-repeat), a band coloured by school, copies shown only when > 1 (data-if). */
const SPELL_MARKUP = `${LINK}
<style>
  .head { display: flex; justify-content: space-between; align-items: center; }
  .pips { display: flex; gap: 1mm; }
  .pip { width: 3mm; height: 3mm; border-radius: 50%; background: #34588c; }
  .band { height: 26mm; border-radius: 2mm; }
  .fire { background: linear-gradient(135deg, #c2410c, #fde68a); }
  .frost { background: linear-gradient(135deg, #1e3a8a, #bae6fd); }
  .light { background: linear-gradient(135deg, #a16207, #fef9c3); }
  .text { flex: 1; }
  .copies { align-self: flex-end; font-size: 2.6mm; color: #5b6170; }
</style>
<div class="frame">
  <div class="head">
    <h1 class="title">{{Name}}</h1>
    <div class="pips"><span class="pip" data-repeat="Cost"></span></div>
  </div>
  <div class="band {{School}}"></div>
  <p class="box text">{{Text}}</p>
  <span class="copies" data-if="Count > 1">×{{Count}}</span>
</div>
`;

/** A grid of stats from project variables. */
const HERO_MARKUP = `${LINK}
<style>
  .stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 3mm; }
  .stat { text-align: center; }
  .stat b { display: block; font-size: 9mm; color: #34588c; }
  .story { flex: 1; font-size: 4mm; }
</style>
<div class="frame">
  <h1 class="title" style="font-size: 10mm">{{hero}}</h1>
  <div class="stats">
    <div class="box stat"><b>{{strength}}</b>Strength</div>
    <div class="box stat"><b>{{agility}}</b>Agility</div>
    <div class="box stat"><b>{{mind}}</b>Mind</div>
  </div>
  <p class="box story">{{story}}</p>
</div>
`;

/** A round token, its value from a deck row; the blue bleed shows past the cut circle. */
const TOKEN_MARKUP = `<style>
  .bleed { height: 100%; padding: var(--bleed); background: #34588c; }
  .token {
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 50%;
    border: 1.2mm solid #34588c;
    background: radial-gradient(circle, #fff, #dbe4f3);
    font-family: "Noto Sans";
    font-size: 9mm;
    font-weight: 700;
    color: #34588c;
  }
</style>
<div class="bleed"><div class="token">{{Value}}</div></div>
`;

export type ColumnSpec = [name: string, type: "text" | "number"];

/** A local table from column specs and rows of values in column order. */
export function localTable(
  name: string,
  specs: ColumnSpec[],
  values: (string | number)[][],
): Table {
  const columns = specs.map(([n, type]) => ({
    id: newId("col"),
    name: n,
    type,
    translatable: false,
  }));
  return {
    id: newId("t"),
    name,
    columns,
    rows: values.map((row) => ({
      id: newId("r"),
      cells: Object.fromEntries(columns.map((c, i) => [c.id, row[i]!])),
    })),
    source: { kind: "local" },
    trash: [],
  };
}

/** A deck of the component over the table; copies from the `countName` column. */
export function addDeck(
  project: Project,
  name: string,
  template: string,
  table: Table,
  countName = "Count",
): void {
  const count = table.columns.find((c) => c.name === countName);
  const deck: Deck = {
    id: newId("d"),
    name,
    template,
    table: table.id,
    countColumn: count?.id,
    overrides: {},
  };
  project.tables.push(table);
  project.decks.push(deck);
}

const spellTable = () =>
  localTable(
    "Spells",
    [
      ["Name", "text"],
      ["School", "text"],
      ["Cost", "number"],
      ["Text", "text"],
      ["Count", "number"],
    ],
    [
      ["Fireball", "fire", 3, "Deal 4 :fire: damage to a creature.", 2],
      ["Frost ray", "frost", 2, "The target skips its next move.", 1],
      ["Blessing", "light", 1, "Restore 3 HP to each ally.", 3],
    ],
  );

/**
 * Sample HTML templates: a spell deck with a table, a character card filled
 * from project variables and a deck of value tokens. Mutates the project.
 */
export function addHtmlSamples(project: Project): void {
  project.stylesheets.push({ id: newId("css"), name: "base", css: BASE_CSS, folder: undefined });
  const spell = addHtmlCard(project, "Spell card", { html: SPELL_MARKUP });
  addDeck(project, "Spells", spell.component.id, spellTable());

  project.variables = {
    ...project.variables,
    hero: { type: "text", value: "Aria" },
    strength: { type: "number", value: 3 },
    agility: { type: "number", value: 5 },
    mind: { type: "number", value: 4 },
    story: { type: "text", value: "A wandering mage who reads the weather in old coins." },
  };
  addHtmlCard(project, "Hero", { kind: "character", html: HERO_MARKUP });
  const token = addHtmlCard(project, "Token", { kind: "token", html: TOKEN_MARKUP });
  // Round, so its print sheet packs in offset rows and cuts along the circle.
  token.component.shape = { kind: "ellipse" };
  const values = [1, 2, 3, 5].map((v) => [v, 2]);
  addDeck(
    project,
    "Tokens",
    token.component.id,
    localTable(
      "Tokens",
      [
        ["Value", "number"],
        ["Count", "number"],
      ],
      values,
    ),
  );
}
