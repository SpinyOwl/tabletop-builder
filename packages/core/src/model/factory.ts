import { webCrypto } from "../crypto";
import { buildBoard } from "../presets/boards";
import { findComponentPreset } from "../presets/components";
import { addHeroDial } from "../presets/heroDial";
import { addHtmlSamples } from "../presets/htmlSamples";
import {
  type ContentLang,
  localizeComponent,
  localizeProject,
  localName,
  STARTER_TEXT,
} from "../presets/presetText";
import { CARD_SIZES, PAPER_SIZES } from "../presets/sizes";
import type { Component, ComponentKind } from "./component";
import type { Deck, Table } from "./data";
import type { GroupNode, Node, NodeType } from "./node";
import { NodeSchema } from "./node";
import { CURRENT_SCHEMA_VERSION, type Project } from "./project";
import type { PrintProfile } from "./print";
import { PrintProfileSchema } from "./print";
import { parseRichText } from "./richtext";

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

export const KIND_DEFAULT_SIZE: Record<ComponentKind, { width: number; height: number }> = {
  card: { width: 63, height: 88 },
  character: { width: 148, height: 210 },
  board: { width: 500, height: 500 },
  token: { width: 25, height: 25 },
  sheet: { width: 210, height: 297 },
  box: { width: 200, height: 150 },
};

/** A new component starting from `kind`'s size, corner and name; the kind itself isn't kept. */
export function createComponent(kind: ComponentKind, init: Partial<Component> = {}): Component {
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
    components: [],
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
  if (preset === "character") project.components.push(findComponentPreset("character")!.build());
  if (preset === "board") {
    const size = KIND_DEFAULT_SIZE.board;
    project.components.push(buildBoard({ kind: "hexMap", name: "Board", ...size }));
  }
  if (preset === "html") addHtmlSamples(project);
  if (preset === "dial") addHeroDial(project, lang);
  return localizeProject(project, lang);
}

/** A poker card template bound to a small table: name, cost, text. */
export function addStarterDeck(project: Project, name = "Deck", lang: ContentLang = "en"): Deck {
  const text = STARTER_TEXT[lang];
  const poker = CARD_SIZES[0]!;
  const col = (n: string) => ({
    id: newId("col"),
    name: n,
    type: "text" as const,
    translatable: false,
  });
  const cName = col(text.columns.name);
  const cCost = { ...col(text.columns.cost), type: "number" as const };
  const cText = col(text.columns.text);
  const cCount = { ...col(text.columns.count), type: "number" as const };
  const row = (n: string, cost: number, text: string, count: number) => ({
    id: newId("r"),
    cells: { [cName.id]: n, [cCost.id]: cost, [cText.id]: text, [cCount.id]: count },
  });
  const table: Table = {
    id: newId("t"),
    name,
    columns: [cName, cCost, cText, cCount],
    rows: text.rows.map((r) => row(...r)),
    source: { kind: "local" },
    trash: [],
  };
  const template = createComponent("card", {
    name: text.template(name),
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
          content: parseRichText(`{{${cName.name}}}`),
          bind: { text: { kind: "template", template: `{{${cName.name}}}` } },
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
          content: parseRichText(`{{${cText.name}}}`),
          bind: { text: { kind: "template", template: `{{${cText.name}}}` } },
        }),
      ],
      "Face",
    ),
  });
  const deck: Deck = {
    id: newId("d"),
    name,
    template: template.id,
    table: table.id,
    countColumn: cCount.id,
    overrides: {},
  };
  project.components.push(localizeComponent(template, lang));
  project.tables.push(table);
  project.decks.push(deck);
  return deck;
}

export function touch(project: Project): Project {
  return { ...project, updatedAt: nowIso() };
}
