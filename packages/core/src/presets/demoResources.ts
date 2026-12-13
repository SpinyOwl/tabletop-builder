import type { Template } from "../model/template";
import type { Keyword, Variable } from "../model/data";
import { createNode, newId } from "../model/factory";
import { TextStyleSchema, type Node } from "../model/node";
import { walk } from "../model/tree";
import { parseRichText } from "../model/richtext";
import type { Asset, Project } from "../model/project";
import { DEMO_FILES } from "./demoArt";
import { DEMO_TEXT, type DemoText } from "./demoText";
import { T } from "./presetNodes";
import { type ContentLang, localName } from "./presetText";

/** The uploaded display font the demo's titles use. */
export const DEMO_FONT = "Philosopher";

const LANGS: readonly ContentLang[] = ["ru", "en"];
const both = (pick: (t: DemoText) => string) =>
  Object.fromEntries(LANGS.map((l) => [l, pick(DEMO_TEXT[l])]));

/** Assets by file name (see DEMO_FILES), stored beforehand by the caller. */
export type DemoAssets = ReadonlyMap<string, Asset>;

const assetId = (assets: DemoAssets, name: string) => assets.get(name)?.id ?? "";

function addVariables(project: Project): void {
  const variables: Record<string, Variable> = {
    edition: { type: "text", value: both((t) => t.extras.edition), folder: undefined },
    accent: { type: "color", value: "#c9a227", folder: undefined },
    players: { type: "number", value: 4, folder: undefined },
  };
  project.variables = { ...project.variables, ...variables };
}

/** Each keyword once: its name in the default language, the other language as a second name. */
function addKeywords(project: Project): void {
  const own = LANGS.find((l) => l === project.defaultLocale) ?? "en";
  const keywords: Keyword[] = DEMO_TEXT[own].extras.keywords.map(([name], i) => ({
    name,
    names: Object.fromEntries(
      LANGS.filter((l) => l !== own).map((l) => [l, DEMO_TEXT[l].extras.keywords[i]![0]]),
    ),
    style: { bold: true, color: "#2f5d3a" },
    reminder: Object.fromEntries(LANGS.map((l) => [l, DEMO_TEXT[l].extras.keywords[i]![1]])),
    folder: undefined,
  }));
  project.keywords.push(...keywords);
}

/** Returns the text between `open` and `close` with its bounds in `text`, or undefined. */
function between(text: string, open: string, close: string, from = 0) {
  const start = text.indexOf(open, from);
  const end = start < 0 ? -1 : text.indexOf(close, start + open.length);
  if (end < 0) return undefined;
  return { start, end: end + close.length, inner: text.slice(start + open.length, end) };
}

/** Sets the `background` of the `.coin` rule to the accent variable. */
function accentCoin(css: string): string {
  const rule = between(css, ".coin {", "}");
  const decl = rule && between(css, "background: ", ";", css.indexOf(".coin {"));
  if (!rule || !decl || decl.end > rule.end) return css;
  return `${css.slice(0, decl.start)}background: var(--accent);${css.slice(decl.end)}`;
}

/** Moves the quest card's <style> into a stylesheet it links, and gives it the display font and accent colour. */
function addQuestStylesheet(project: Project, text: DemoText): void {
  const markup = project.markups.find((m) => m.name === text.quests.kind);
  const style = markup && between(markup.html, "<style>", "</style>");
  if (!markup || !style) return;
  const css = accentCoin(
    style.inner.replace('font-family: "Noto Serif"', `font-family: "${DEMO_FONT}"`),
  );
  project.stylesheets.push({ id: newId("css"), name: "quest", css, folder: undefined });
  const rest = markup.html.slice(style.end).replace(/^\n/, "");
  markup.html = `${markup.html.slice(0, style.start)}<link rel="stylesheet" href="styles/quest.css">\n${rest}`;
  for (const c of project.templates)
    if (c.face.children.some((n) => n.type === "html" && n.markup === markup.id))
      for (const n of c.face.children) if (n.type === "html") n.vars["--accent"] = "{{accent}}";
}

/** Card back: the logo picture, title in the display font, edition and players from variables. */
function dressCardBack(back: Template | undefined, lang: ContentLang, logo: string): void {
  if (!back) return;
  for (const n of back.face.children)
    if (n.type === "text" && n.name === localName("Name", lang)) n.textStyle.font = DEMO_FONT;
  back.face.children.push(
    createNode({
      type: "image",
      name: localName("Logo", lang),
      transform: T(19.5, 12),
      w: 24,
      h: 24,
      fit: "contain",
      asset: logo,
    }),
    createNode({
      type: "text",
      name: localName("Edition", lang),
      transform: T(6, 70),
      box: { w: 51, h: 6, fit: "shrink" },
      content: parseRichText("{{edition}} · 1–{{players}}"),
      textStyle: TextStyleSchema.parse({
        size: 2.6,
        fill: "#c9a227",
        align: "center",
        valign: "middle",
      }),
    }),
  );
}

/** Character sheet: portrait from the table's image column, name in the display font. */
function addPortraits(project: Project, lang: ContentLang, assets: DemoAssets): void {
  const text = DEMO_TEXT[lang];
  const table = project.tables.find((t) => t.name === text.sheets.name);
  const deck = table && project.decks.find((d) => d.table === table.id);
  const sheet = deck && project.templates.find((c) => c.id === deck.template);
  if (!table || !sheet) return;
  const column = {
    id: newId("col"),
    name: text.extras.portrait,
    type: "image" as const,
    translatable: false,
  };
  table.columns.push(column);
  const pictures = [DEMO_FILES.ranger, DEMO_FILES.druid];
  table.rows.forEach((row, i) => (row.cells[column.id] = assetId(assets, pictures[i % 2]!)));
  const portraitOf = (n: Node): Node => {
    if (n.type === "text" && n.name === localName("Name", lang)) n.textStyle.font = DEMO_FONT;
    if (n.type !== "rect" || n.name !== localName("Art", lang)) return n;
    return createNode({
      type: "image",
      name: n.name,
      transform: n.transform,
      w: n.w,
      h: n.h,
      fit: "cover",
      bind: { asset: { kind: "template", template: `{{${column.name}}}` } },
    });
  };
  // The sheet is layered (its XP slider has layers), so look through every group.
  walk(sheet.face, (g) => {
    if (g.type === "group") g.children = g.children.map(portraitOf);
  });
}

/**
 * Adds what the demo needs files for, once the caller stored them: images,
 * the uploaded display font, custom icons; plus a stylesheet, variables and
 * keywords. Mutates the project.
 */
export function addDemoResources(project: Project, lang: ContentLang, assets: DemoAssets): void {
  const text = DEMO_TEXT[lang];
  project.assets.push(...assets.values());
  const font = assets.get(DEMO_FILES.font);
  if (font)
    project.fonts.push({
      family: DEMO_FONT,
      asset: font.id,
      source: "upload",
      weight: 700,
      style: "normal",
    });
  project.icons.push(
    { code: "acorn", asset: assetId(assets, DEMO_FILES.acorn), folder: undefined },
    { code: "paw", asset: assetId(assets, DEMO_FILES.paw), folder: undefined },
  );
  addVariables(project);
  addKeywords(project);
  addQuestStylesheet(project, text);
  dressCardBack(
    project.templates.find((c) => c.name === text.back.name),
    lang,
    assetId(assets, DEMO_FILES.logo),
  );
  addPortraits(project, lang, assets);
}
