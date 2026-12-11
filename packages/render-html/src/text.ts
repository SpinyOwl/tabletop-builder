import {
  BUILTIN_ICON_MAP,
  keywordLabel,
  parseRichText,
  type RichText,
  type RunStyle,
} from "@ttb/core";
import type { MarkupContext } from "./context";

const PLACEHOLDER = /\{\{([^{}]+)\}\}/g;
const TOKEN = /(\{\{[^{}]+\}\}|:[a-z0-9_+-]+:)/gi;
const TRANSLATION = "t:";
const KEYWORD = "keyword:";

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** A data value made safe inside CSS: it can't close a rule, a declaration or the style. */
export function cssSafe(value: string): string {
  return value.replace(/[;{}<>\\\n\r]/g, "");
}

/** Plain value of {{name}} or {{t:key}}; undefined keeps the placeholder. */
function placeholderValue(name: string, ctx: MarkupContext): string | undefined {
  if (name.startsWith(TRANSLATION)) return ctx.translate(name.slice(TRANSLATION.length).trim());
  if (name.startsWith(KEYWORD)) return name.slice(KEYWORD.length).trim();
  return ctx.resolveField(name);
}

/** Fills placeholders with plain text (attributes, CSS); `encode` makes each value safe. */
export function fillPlain(
  template: string,
  ctx: MarkupContext,
  encode: (value: string) => string = (v) => v,
): string {
  return template.replace(PLACEHOLDER, (match, name: string) => {
    const value = placeholderValue(name.trim(), ctx);
    return value === undefined ? match : encode(value);
  });
}

function styleAttr(style: RunStyle): string {
  return style.color ? ` style="color:${escapeHtml(cssSafe(style.color))}"` : "";
}

function styledText(text: string, style: RunStyle | undefined): string {
  let html = escapeHtml(text);
  if (!style) return html;
  if (style.underline) html = `<u>${html}</u>`;
  if (style.italic) html = `<i>${html}</i>`;
  if (style.bold) html = `<b>${html}</b>`;
  return style.color ? `<span${styleAttr(style)}>${html}</span>` : html;
}

/** Project icons are images; built-in ones are inline paths in the text colour. */
function iconHtml(code: string, ctx: MarkupContext): string | undefined {
  const asset = ctx.icons.get(code);
  const href = asset ? ctx.assetHref(asset) : undefined;
  if (href) return `<img class="ttb-icon" src="${escapeHtml(href)}" alt="${escapeHtml(code)}">`;
  const builtin = BUILTIN_ICON_MAP.get(code);
  if (!builtin) return undefined;
  return `<svg class="ttb-icon" viewBox="0 0 24 24"><path fill="currentColor" d="${escapeHtml(builtin.d)}"/></svg>`;
}

const isIcon = (code: string, ctx: MarkupContext) =>
  ctx.icons.has(code) || BUILTIN_ICON_MAP.has(code);

function keywordHtml(name: string, ctx: MarkupContext): string {
  const keyword = ctx.keywords.get(name);
  const text = keyword ? keywordLabel(keyword, ctx.locale) : name;
  return `<span class="ttb-keyword">${styledText(text, keyword?.style ?? { bold: true })}</span>`;
}

/**
 * Rich text of a table value as HTML. Values may hold markup (**bold**,
 * :icon:, {{keyword:X}}); fields inside a value expand one level deep.
 */
export function runsToHtml(runs: RichText, ctx: MarkupContext, depth = 0): string {
  const nested = (value: string | undefined, placeholder: string) => {
    if (value === undefined) return escapeHtml(placeholder);
    return depth < 1 ? runsToHtml(parseRichText(value), ctx, depth + 1) : escapeHtml(value);
  };
  return runs
    .map((run) => {
      switch (run.t) {
        case "text":
          return styledText(run.text, run.style);
        case "break":
          return "<br>";
        case "icon":
          return iconHtml(run.code, ctx) ?? escapeHtml(`:${run.code}:`);
        case "keyword":
          return keywordHtml(run.name, ctx);
        case "translation":
          return nested(ctx.translate(run.key), `{{t:${run.key}}}`);
        case "field":
          return nested(ctx.resolveField(run.name), `{{${run.name}}}`);
      }
    })
    .join("");
}

/**
 * HTML for a text node of the markup. Only {{…}} and known :icon: codes are
 * special here; *, _ and other card-text markup are plain characters, since
 * the author writes <b> and <i> in HTML.
 */
export function markupTextToHtml(text: string, ctx: MarkupContext): string {
  return text
    .split(TOKEN)
    .map((part) => {
      if (/^:[a-z0-9_+-]+:$/i.test(part) && isIcon(part.slice(1, -1), ctx)) {
        return iconHtml(part.slice(1, -1), ctx) ?? escapeHtml(part);
      }
      if (part.startsWith("{{") && part.endsWith("}}")) return runsToHtml(parseRichText(part), ctx);
      return escapeHtml(part);
    })
    .join("");
}
