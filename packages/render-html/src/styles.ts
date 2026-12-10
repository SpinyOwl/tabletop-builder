import { isTag, isText, type ChildNode, type Element, type ParentNode } from "domhandler";
import type { IssueList, MarkupContext, MarkupSources } from "./context";
import { relink } from "./dom";
import { cssSafe, fillPlain } from "./text";
import { resolveCssUrls } from "./urls";

const STYLES_PREFIX = "styles/";
const CSS_EXTENSION = ".css";

function stylesheetName(href: string): string {
  let name = href.trim();
  if (name.startsWith("./")) name = name.slice(2);
  if (name.startsWith(STYLES_PREFIX)) name = name.slice(STYLES_PREFIX.length);
  if (name.toLowerCase().endsWith(CSS_EXTENSION)) name = name.slice(0, -CSS_EXTENSION.length);
  try {
    return decodeURIComponent(name);
  } catch {
    return name;
  }
}

function linkedCss(el: Element, sources: MarkupSources, issues: IssueList): string | undefined {
  const href = el.attribs.href ?? "";
  const name = stylesheetName(href);
  const sheet = sources.stylesheets.find((s) => s.name === name);
  if (!sheet) issues.add("missingStylesheet", href);
  return sheet?.css;
}

function styleText(el: Element): string {
  return el.children
    .filter(isText)
    .map((t) => t.data)
    .join("");
}

/** <style> and <link rel="stylesheet"> elements, in document order, removed from the tree. */
function takeStyleElements(parent: ParentNode, found: Element[]): void {
  parent.children = parent.children.filter((child: ChildNode) => {
    if (!isTag(child)) return true;
    if (child.name === "style" || child.name === "link") {
      found.push(child);
      return false;
    }
    takeStyleElements(child, found);
    return true;
  });
  relink(parent);
}

/**
 * Pulls the markup's CSS out of the tree: linked project stylesheets (with
 * their {{…}} filled) and <style> blocks, url() pointed at project assets.
 */
export function extractStyles(
  root: ParentNode,
  sources: MarkupSources,
  ctx: MarkupContext,
  issues: IssueList,
): string[] {
  const elements: Element[] = [];
  takeStyleElements(root, elements);
  const cssOf = (el: Element) =>
    el.name === "style"
      ? styleText(el)
      : fillPlain(linkedCss(el, sources, issues) ?? "", ctx, cssSafe);
  return elements
    .map((el) =>
      issues.within(el.startIndex, () => {
        const css = cssOf(el);
        return css.trim() ? resolveCssUrls(css, sources, ctx, issues) : "";
      }),
    )
    .filter((css) => css);
}
