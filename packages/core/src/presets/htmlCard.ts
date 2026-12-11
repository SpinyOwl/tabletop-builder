import type { Component, ComponentKind } from "../model/component";
import { createComponent, createGroup, createNode, newId } from "../model/factory";
import type { Markup } from "../model/markup";
import type { Project } from "../model/project";
import { nextNumberedName } from "../model/tree";
import { type ContentLang, STARTER_TEXT } from "./presetText";

/**
 * Starter markup of a new HTML card: a frame, a title, an art box and a text
 * box, bound to the starter deck's columns in `lang`.
 */
export function starterMarkup(lang: ContentLang = "en"): string {
  const { name, text } = STARTER_TEXT[lang].columns;
  return `<style>
  .card {
    height: 100%;
    display: flex;
    flex-direction: column;
    gap: 2mm;
    padding: calc(var(--bleed) + var(--safe));
    background: #f6f1e7;
    font-family: "Noto Sans";
    font-size: 3.2mm;
    color: #1b1b1f;
  }
  .title { margin: 0; font-size: 5mm; font-weight: 700; }
  .art { height: 30mm; border-radius: 2mm; background: linear-gradient(135deg, #c2410c, #fde68a); }
  .text { flex: 1; padding: 2mm; border-radius: 2mm; background: #fff; line-height: 1.35; }
</style>
<div class="card">
  <h1 class="title">{{${name}}}</h1>
  <div class="art"></div>
  <p class="text">{{${text}}}</p>
</div>
`;
}

export const STARTER_MARKUP = starterMarkup();

/** CSS variables every html node of an HTML card sets: card bleed and safe zone. */
function cardVars(component: Component): Record<string, string> {
  return { "--bleed": `${component.bleed}mm`, "--safe": `${component.safe}mm` };
}

export interface HtmlCardOptions {
  kind?: ComponentKind;
  /** Markup source; the starter card in `lang` when absent. */
  html?: string;
  lang?: ContentLang;
}

/**
 * Adds a markup and a component drawn by it: one html node over the whole
 * side including bleed. Returns both. Mutates the project.
 */
export function addHtmlCard(
  project: Project,
  name: string,
  { kind = "card", lang = "en", html = starterMarkup(lang) }: HtmlCardOptions = {},
): { component: Component; markup: Markup } {
  const names = new Set([...project.components, ...project.markups].map((x) => x.name));
  const unique = names.has(name) ? nextNumberedName(name, names) : name;
  const markup: Markup = { id: newId("mk"), name: unique, html, folder: undefined };
  const component = createComponent(kind, { name: unique });
  const b = component.bleed;
  const block = createNode({
    type: "html",
    name: "HTML",
    w: component.width + 2 * b,
    h: component.height + 2 * b,
    markup: markup.id,
    vars: cardVars(component),
    transform: { x: -b, y: -b, rotate: 0, scaleX: 1, scaleY: 1 },
  });
  component.face = createGroup([block], "Face");
  project.markups.push(markup);
  project.components.push(component);
  return { component, markup };
}

/** A new empty markup or stylesheet under the next free name. Mutates the project. */
export function addTextResource(
  project: Project,
  kind: "markup" | "stylesheet",
  name: string,
): string {
  const list = kind === "markup" ? project.markups : project.stylesheets;
  const names = new Set(list.map((x) => x.name));
  const id = newId(kind === "markup" ? "mk" : "css");
  const unique = names.has(name) ? nextNumberedName(name, names) : name;
  if (kind === "markup") project.markups.push({ id, name: unique, html: "", folder: undefined });
  else project.stylesheets.push({ id, name: unique, css: "", folder: undefined });
  return id;
}
