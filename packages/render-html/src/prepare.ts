import render from "dom-serializer";
import { parseDocument } from "htmlparser2";
import { bindChildren } from "./bind";
import { IssueList, type MarkupContext, type MarkupIssue, type MarkupSources } from "./context";
import { sanitize } from "./sanitize";
import { extractStyles } from "./styles";
import { cssSafe, escapeHtml, fillPlain } from "./text";
import { resolveCssUrls } from "./urls";

/** Markup of one card, ready for the HTML engine. */
export interface PreparedMarkup {
  /** Body HTML wrapped in a `.ttb-root` block that fills the node. */
  html: string;
  /** Stylesheets in cascade order: base rules, then the markup's own. */
  css: string[];
  issues: MarkupIssue[];
}

/** Rules every markup starts from: the root fills the node, boxes include padding and border. */
export const BASE_CSS =
  ".ttb-root{width:100%;height:100%;box-sizing:border-box}" +
  ".ttb-root *{box-sizing:border-box}" +
  ".ttb-icon{height:1em;width:auto;vertical-align:-0.15em}" +
  "svg.ttb-icon{width:1em}";

function rootStyle(
  vars: Record<string, string>,
  sources: MarkupSources,
  ctx: MarkupContext,
  issues: IssueList,
): string {
  const declarations = Object.entries(vars)
    .map(([name, value]) => `${name}:${fillPlain(value, ctx, cssSafe)}`)
    .join(";");
  if (!declarations) return "";
  return ` style="${escapeHtml(resolveCssUrls(declarations, sources, ctx, issues))}"`;
}

/**
 * Fills a markup for one card: {{…}}, data-if and data-repeat, then removes
 * anything unsafe and pulls the CSS out. `vars` are the html node's CSS
 * custom properties, set on the root.
 */
export function prepareMarkup(
  html: string,
  sources: MarkupSources,
  ctx: MarkupContext,
  vars: Record<string, string> = {},
): PreparedMarkup {
  const issues = new IssueList();
  const doc = parseDocument(html);
  bindChildren(doc, ctx);
  sanitize(doc, sources, ctx, issues);
  const css = extractStyles(doc, sources, ctx, issues);
  const style = rootStyle(vars, sources, ctx, issues);
  const body = render(doc, { encodeEntities: "utf8" });
  return {
    html: `<div class="ttb-root"${style}>${body}</div>`,
    css: [BASE_CSS, ...css],
    issues: issues.items,
  };
}
