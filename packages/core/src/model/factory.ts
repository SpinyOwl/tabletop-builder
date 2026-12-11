import { webCrypto } from "../crypto";
import { buildBoard } from "../presets/boards";
import { findTemplatePreset } from "../presets/templates";
import { addHeroDial } from "../presets/heroDial";
import { addHtmlSamples } from "../presets/htmlSamples";
import {
  type ContentLang,
  localizeTemplate,
  localizeProject,
  localName,
  STARTER_TEXT,
} from "../presets/presetText";
import { CARD_SIZES, PAPER_SIZES } from "../presets/sizes";
import type { Template, TemplateKind } from "./template";
import type { Deck, Table } from "./data";
import type { GroupNode, Node, NodeType } from "./node";
import { NodeSchema } from "./node";
import { CURRENT_SCHEMA_VERSION, type Project } from "./project";
import type { PrintProfile } from "./print";
import { PrintProfileSchema } from "./print";
import { parseRichText } from "./richtext";
import { nextNumberedName } from "./tree";
import { copiesColumn } from "../data/rowName";

const ALPHABET = "0123456789abcdefghijklmnopqrstuvwxyz";

/** Short random id with a readable prefix, e.g. "n_k3j9x2ab". */
export function newId(prefix: string): string {
  const bytes = new Uint8Array(10);
  webCrypto.getRandomValues(bytes);
  let s = "";
  for (const b of bytes) s += ALPHABET[b % ALPHABET.length];
  return `${prefix}_${s}`;
}

const nowIso = () => new Date().toISOString();

type NodeInit<T extends NodeType> = { type: T } & Partial<
  Omit<Extract<Node, { type: T }>, "type">
> &
  Record<string, unknown>;

/** Builds a valid node with defaults filled in by the schema. */
export function createNode<T extends NodeType>(init: NodeInit<T>): Extract<Node, { type: T }> {
  return NodeSchema.parse({ id: newId("n"), ...init }) as Extract<Node, { type: T }>;
}

export function createGroup(children: Node[] = [], name?: string): GroupNode {
  return createNode({ type: "group", children, ...(name ? { name } : {}) });
}

export const KIND_DEFAULT_SIZE: Record<TemplateKind, { width: number; height: number }> = {
  card: { width: 63, height: 88 },
  character: { width: 148, height: 210 },
  board: { width: 500, height: 500 },
  token: { width: 25, height: 25 },
  sheet: { width: 210, height: 297 },
  box: { width: 200, height: 150 },
};

/** A new template starting from `kind`'s size, corner and name; the kind itself isn't kept. */
export function createTemplate(kind: TemplateKind, init: Partial<Template> = {}): Template {
  const size = KIND_DEFAULT_SIZE[kind];
  return {
    id: newId("c"),
    name: kind,
    width: size.width,
    height: size.height,
    radius: kind === "card" ? 3 : 0,
    shape: { kind: "rect" },
    bleed: 3,
    safe: 3,
    face: createGroup([], "Face"),
    patches: {},
    parts: [],
    joints: [],
    ...init,
  };
}

export function createPrintProfile(init: Partial<PrintProfile> = {}): PrintProfile {
  return PrintProfileSchema.parse({ id: newId("pp"), name: "A4", paper: PAPER_SIZES[0], ...init });
}

export type ProjectPreset = "blank" | "deck" | "character" | "board" | "html" | "dial";

/** A new project from `preset`, with names and sample data written in `lang`. */
export function createProject(
  name: string,
  preset: ProjectPreset = "blank",
  lang: ContentLang = "en",
): Project {
  const now = nowIso();
  const project: Project = {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    id: newId("p"),
    name,
    createdAt: now,
    updatedAt: now,
    locales: ["en"],
    defaultLocale: "en",
    templates: [],
    decks: [],
    tables: [],
    variables: {},
    icons: [],
    keywords: [],
    terrains: [],
    assets: [],
    fonts: [],
    fallbackFonts: {},
    printProfiles: [createPrintProfile()],
    markups: [],
    stylesheets: [],
    folders: [],
  };
  if (preset === "deck") addStarterDeck(project, localName("Deck", lang), lang);
  // Character and board projects start from a drawn sample, so the library thumbnail shows it.
  if (preset === "character") project.templates.push(findTemplatePreset("character")!.build());
  if (preset === "board") {
    const size = KIND_DEFAULT_SIZE.board;
    project.templates.push(buildBoard({ kind: "hexMap", name: "Board", ...size }));
  }
  if (preset === "html") addHtmlSamples(project);
  if (preset === "dial") addHeroDial(project, lang);
  return localizeProject(project, lang);
}

/** A small sample table: name, cost, text and copies, rows in `lang`. */
export function starterTable(name: string, lang: ContentLang = "en"): Table {
  const text = STARTER_TEXT[lang];
  const col = (n: string, type: "text" | "number" = "text") => ({
    id: newId("col"),
    name: n,
    type,
    translatable: false,
  });
  const { name: cName, cost, text: cText, count } = text.columns;
  const columns = [col(cName), col(cost, "number"), col(cText), col(count, "number")];
  const rows = text.rows.map((values) => ({
    id: newId("r"),
    cells: Object.fromEntries(columns.map((c, i) => [c.id, values[i]!])),
  }));
  return { id: newId("t"), name, columns, rows, source: { kind: "local" }, trash: [] };
}

/** A poker card template bound to the starter table's name and text columns. */
export function starterTemplate(name: string, lang: ContentLang = "en"): Template {
  const poker = CARD_SIZES[0]!;
  const { name: nameColumn, text: textColumn } = STARTER_TEXT[lang].columns;
  const template = createTemplate("card", {
    name,
    width: poker.width,
    height: poker.height,
    face: createGroup(
      [
        createNode({
          type: "rect",
          name: "Background",
          // Covers the bleed so trimming never leaves a white edge.
          transform: { x: -3, y: -3, rotate: 0, scaleX: 1, scaleY: 1 },
          w: poker.width + 6,
          h: poker.height + 6,
          style: { fill: "#f4efe4" },
        }),
        createNode({
          type: "rect",
          name: "Frame",
          transform: { x: 3, y: 3, rotate: 0, scaleX: 1, scaleY: 1 },
          w: poker.width - 6,
          h: poker.height - 6,
          style: { stroke: "#34588c", strokeWidth: 0.8, radius: 2 },
        }),
        createNode({
          type: "text",
          name: "Name",
          transform: { x: 6, y: 7, rotate: 0, scaleX: 1, scaleY: 1 },
          box: { w: 40, h: 7, fit: "shrink" },
          content: parseRichText(`{{${nameColumn}}}`),
          bind: { text: { kind: "template", template: `{{${nameColumn}}}` } },
        }),
        createNode({
          type: "ellipse",
          name: "Cost",
          transform: { x: 48, y: 5, rotate: 0, scaleX: 1, scaleY: 1 },
          w: 10,
          h: 10,
          style: { fill: "#34588c" },
        }),
        createNode({
          type: "text",
          name: "Text",
          transform: { x: 6, y: 52, rotate: 0, scaleX: 1, scaleY: 1 },
          box: { w: 51, h: 28, fit: "shrink" },
          content: parseRichText(`{{${textColumn}}}`),
          bind: { text: { kind: "template", template: `{{${textColumn}}}` } },
        }),
      ],
      "Face",
    ),
  });
  return localizeTemplate(template, lang);
}

/** Where a new deck's template and table come from: existing ones by id, or fresh starters when absent. */
export interface DeckSources {
  template?: string | undefined;
  table?: string | undefined;
}

/**
 * Adds a deck named `name` over an existing template and table, or over new
 * starter ones (a poker card bound to a small table of names, costs and
 * texts) for each one not given. Copies come from the table's "Count"
 * column. Mutates the project.
 */
export function addDeckFrom(
  project: Project,
  name: string,
  sources: DeckSources = {},
  lang: ContentLang = "en",
): Deck {
  const existing = <T extends { id: string }>(list: T[], id: string | undefined) =>
    id === undefined ? undefined : list.find((x) => x.id === id);
  const template =
    existing(project.templates, sources.template) ??
    pushed(project.templates, starterTemplate(STARTER_TEXT[lang].template(name), lang));
  const table =
    existing(project.tables, sources.table) ?? pushed(project.tables, starterTable(name, lang));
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

/** The starter deck: new sample template and table. Mutates the project. */
export function addStarterDeck(project: Project, name = "Deck", lang: ContentLang = "en"): Deck {
  return addDeckFrom(project, name, {}, lang);
}

/** A table with one text column for names and no rows, under a free name. Mutates the project. */
export function addEmptyTable(project: Project, name: string, lang: ContentLang = "en"): Table {
  const taken = new Set(project.tables.map((t) => t.name));
  const column = { id: newId("col"), name: STARTER_TEXT[lang].columns.name, type: "text" as const };
  return pushed(project.tables, {
    id: newId("t"),
    name: taken.has(name) ? nextNumberedName(name, taken) : name,
    columns: [{ ...column, translatable: false }],
    rows: [],
    source: { kind: "local" },
    trash: [],
  });
}

function pushed<T>(list: T[], item: T): T {
  list.push(item);
  return item;
}

export function touch(project: Project): Project {
  return { ...project, updatedAt: nowIso() };
}
