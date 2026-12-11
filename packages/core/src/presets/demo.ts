import type { Component } from "../model/component";
import type { Deck, Table } from "../model/data";
import {
  addStarterDeck,
  createComponent,
  createGroup,
  createNode,
  createProject,
  newId,
} from "../model/factory";
import type { Project } from "../model/project";
import { addVariant } from "../data/variants";
import { findComponentPreset } from "./components";
import { addDemoBoards } from "./demoBoards";
import { addDemoTokens } from "./demoTokens";
import { addDemoTranslations, phrase } from "./demoTranslations";
import { DEMO_TEXT, type DemoText } from "./demoText";
import { addHeroDial } from "./heroDial";
import { addHtmlCard } from "./htmlCard";
import { addDeck, localTable } from "./htmlSamples";
import { sliderPreset } from "./mechanics";
import { ACCENT, T, background, text as textNode } from "./presetNodes";
import {
  type ContentLang,
  HERO_TEXT,
  localizeComponent,
  localizeProject,
  localName,
  renameFields,
  rewriteTexts,
} from "./presetText";

const GOLD = "#c9a227";
const FOREST = "#2f5d3a";

/** The shared card back: forest green, a gold frame and the game's title. */
function addCardBack(project: Project, text: DemoText): Component {
  const back = createComponent("card", {
    name: text.back.name,
    face: createGroup(
      [
        background(63, 88, FOREST),
        createNode({
          type: "rect",
          name: "Frame",
          transform: T(4, 4),
          w: 55,
          h: 80,
          style: { stroke: GOLD, strokeWidth: 0.8, radius: 2 },
        }),
        textNode("Name", phrase("title"), [6, 36, 51, 16], {
          font: "Noto Serif",
          size: 6,
          weight: 700,
          fill: GOLD,
          align: "center",
          valign: "middle",
        }),
      ],
      "Face",
    ),
  });
  project.components.push(back);
  return back;
}

/** Spells: the starter deck with a back, plus a gold "legendary" variant picked per row. */
function addSpells(project: Project, text: DemoText, lang: ContentLang, back: Component): void {
  const deck = addStarterDeck(project, text.spells, lang);
  const template = project.components.find((c) => c.id === deck.template)!;
  template.sharedBack = back.id;
  const variant = addVariant(project, template.id, text.legendary.name)!;
  for (const node of template.face.children) {
    if (node.name === localName("Frame", lang))
      variant.patches[node.id] = { style: { stroke: GOLD, strokeWidth: 1.6, radius: 2 } };
    if (node.name === localName("Cost", lang)) variant.patches[node.id] = { style: { fill: GOLD } };
  }
  const table = project.tables.find((t) => t.id === deck.table)!;
  pickVariant(table, deck, text.legendary.column, text.legendary.card, variant.name);
}

/** Adds the column that picks each card's template and sets it to `variant` on the `card` row. */
function pickVariant(table: Table, deck: Deck, name: string, card: string, variant: string) {
  const column = { id: newId("col"), name, type: "text" as const, translatable: false };
  table.columns.push(column);
  const nameId = table.columns[0]!.id;
  for (const row of table.rows) row.cells[column.id] = row.cells[nameId] === card ? variant : "";
  deck.templateColumn = column.id;
}

function questMarkup({ quests }: DemoText): string {
  const { name, reward, text } = quests.columns;
  return `<style>
  .card {
    height: 100%;
    display: flex;
    flex-direction: column;
    gap: 2mm;
    padding: calc(var(--bleed) + var(--safe));
    background: linear-gradient(180deg, #e8efe3, #f6f1e7);
    font-family: "Noto Sans";
    font-size: 3.2mm;
    line-height: 1.35;
    color: #1b1b1f;
  }
  .kind { font-size: 2.4mm; letter-spacing: 0.3mm; color: ${FOREST}; }
  .title { margin: 0; font-family: "Noto Serif"; font-size: 5mm; font-weight: 700; }
  .art { height: 26mm; border-radius: 2mm; background: linear-gradient(135deg, ${FOREST}, #a3c98a); }
  .text { flex: 1; margin: 0; padding: 2mm; border-radius: 2mm; background: #fff; }
  .reward { display: flex; align-items: center; gap: 1mm; font-weight: 700; }
  .coin { width: 3.2mm; height: 3.2mm; border-radius: 50%; background: ${GOLD}; }
</style>
<div class="card">
  <span class="kind">{{t:quest}}</span>
  <h1 class="title">{{${name}}}</h1>
  <div class="art"></div>
  <p class="text">{{${text}}}</p>
  <div class="reward">{{t:reward}} <span class="coin" data-repeat="'${reward}'"></span></div>
</div>
`;
}

/** Quests: an HTML/CSS card over a table, coins repeated by the reward. */
function addQuests(project: Project, text: DemoText, back: Component): void {
  const { quests } = text;
  const card = addHtmlCard(project, quests.kind, { html: questMarkup(text) });
  const { name, reward, text: body, count } = quests.columns;
  const table = localTable(
    quests.name,
    [
      [name, "text"],
      [reward, "number"],
      [body, "text"],
      [count, "number"],
    ],
    quests.rows.map((r) => [...r]),
  );
  card.component.sharedBack = back.id;
  addDeck(project, quests.name, card.component.id, table, count);
}

/** XP slider under the abilities box, captioned on its left. */
function addXpSlider(sheet: Component, caption: string): void {
  for (const node of sheet.face.children) {
    if (node.type === "rect" && node.name === "Abilities") node.h = 104;
    if (node.type === "text" && node.name === "Abilities text") node.box.h = 96;
  }
  const slider = sliderPreset({ x: 40, y: 182 });
  sheet.face.children.push(
    textNode("XP", phrase("xp"), [10, 185, 28, 10], {
      size: 4,
      weight: 700,
      fill: ACCENT,
      valign: "middle",
    }),
    ...slider.nodes,
  );
  slider.rig(sheet, { name: caption });
}

/** Character sheets: the preset sheet with an XP slider, one per row of a table. */
function addCharacterSheets(project: Project, text: DemoText, lang: ContentLang): void {
  const { sheets } = text;
  const sheet = findComponentPreset("character")!.build();
  addXpSlider(sheet, sheets.xp);
  localizeComponent(sheet, lang);
  rewriteTexts(sheet, renameFields(sheets.fields));
  // Stat captions read from the {{t:key}} table, so they follow the shown language.
  const f = sheets.fields;
  const captions = {
    [f.Health]: phrase("health"),
    [f.Mana]: phrase("mana"),
    [f.Speed]: phrase("speed"),
  };
  rewriteTexts(sheet, (markup) => captions[markup] ?? markup);
  sheet.name = sheets.template;
  project.components.push(sheet);
  const table = localTable(
    sheets.name,
    [
      [f.Name, "text"],
      [f.Class, "text"],
      [f.Health, "number"],
      [f.Mana, "number"],
      [f.Speed, "number"],
      [f.Abilities, "text"],
    ],
    sheets.rows.map((r) => [...r]),
  );
  addDeck(project, sheets.name, sheet.id, table);
}

/** Heroes with a health dial, and a standee for each of them over the same table. */
function addHeroes(project: Project, text: DemoText, lang: ContentLang): void {
  addHeroDial(project, lang);
  const heroes = project.decks.at(-1)!;
  const hero = project.components.find((c) => c.id === heroes.template)!;
  rewriteTexts(hero, (markup) => (markup === HERO_TEXT[lang].hint ? phrase("hint") : markup));
  const table = project.tables.find((t) => t.id === heroes.table)!;
  const standee = findComponentPreset("standee")!.build();
  localizeComponent(standee, lang);
  rewriteTexts(standee, renameFields({ Name: table.columns[0]!.name }));
  standee.name = text.standee;
  project.components.push(standee);
  project.decks.push({
    id: newId("d"),
    name: text.standees,
    template: standee.id,
    table: table.id,
    countColumn: heroes.countColumn,
    overrides: {},
  });
}

/** Everything the demo holds, written in `lang`; mutates the project. */
export function addDemo(project: Project, lang: ContentLang = "en"): void {
  const text = DEMO_TEXT[lang];
  const back = addCardBack(project, text);
  addSpells(project, text, lang, back);
  addQuests(project, text, back);
  addHeroes(project, text, lang);
  addCharacterSheets(project, text, lang);
  addDemoTokens(project, text, lang);
  addDemoBoards(project, text);
  addDemoTranslations(project, lang);
  localizeProject(project, lang);
}

/**
 * The demo project, "Forest Wardens": one of every kind of component — table
 * decks with backs and a variant, HTML cards, a hero with a dial, character
 * sheets with a slider, standees, tokens of every shape and a token set, a
 * terrain hex map over several sheets with its cells in a table, a square
 * arena and a score track.
 */
export function createDemoProject(name: string, lang: ContentLang = "en"): Project {
  const project = createProject(name, "blank", lang);
  addDemo(project, lang);
  return project;
}
