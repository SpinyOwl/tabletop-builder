import { isTag, type ChildNode, type Element, type ParentNode } from "domhandler";
import { relink, removeAttribute } from "./dom";
import type { IssueList, MarkupContext, MarkupSources } from "./context";
import { resolveCssUrls, resolveUrl } from "./urls";

/** Elements that run code, load other documents or take input: never drawn. */
const DROPPED_TAGS = new Set([
  "script",
  "iframe",
  "frame",
  "frameset",
  "object",
  "embed",
  "applet",
  "base",
  "meta",
  "noscript",
  "template",
  "form",
  "input",
  "button",
  "select",
  "textarea",
  "audio",
  "video",
  "canvas",
  "portal",
]);
const URL_ATTRS = new Set(["src", "href", "xlink:href", "poster", "background"]);
const DROPPED_ATTRS = new Set(["srcset", "srcdoc", "formaction", "action", "ping"]);

function isEventHandler(name: string): boolean {
  return name.toLowerCase().startsWith("on");
}

/** <link rel="stylesheet"> is kept for the style pass; other links are dropped. */
function isStylesheetLink(el: Element): boolean {
  return el.name === "link" && /\bstylesheet\b/i.test(el.attribs.rel ?? "");
}

function cleanAttributes(
  el: Element,
  sources: MarkupSources,
  ctx: MarkupContext,
  issues: IssueList,
): void {
  for (const [name, value] of Object.entries(el.attribs)) {
    const lower = name.toLowerCase();
    if (isEventHandler(lower) || DROPPED_ATTRS.has(lower)) {
      issues.add("droppedAttribute", `${el.name} ${lower}`);
      removeAttribute(el, name);
    } else if (URL_ATTRS.has(lower) && !isStylesheetLink(el)) {
      const url = resolveUrl(value, sources, ctx, issues);
      if (url) el.attribs[name] = url;
      else removeAttribute(el, name);
    } else if (lower === "style") {
      el.attribs[name] = resolveCssUrls(value, sources, ctx, issues);
    }
  }
}

function keep(node: ChildNode, issues: IssueList): boolean {
  if (!isTag(node)) return node.type === "text";
  const name = node.name.toLowerCase();
  if (DROPPED_TAGS.has(name) || (name === "link" && !isStylesheetLink(node))) {
    issues.add("droppedTag", name);
    return false;
  }
  return true;
}

/**
 * Removes everything that could run code or reach the network, and points
 * src/href/url() at project assets. Works in place.
 */
export function sanitize(
  parent: ParentNode,
  sources: MarkupSources,
  ctx: MarkupContext,
  issues: IssueList,
): void {
  parent.children = parent.children.filter((child) =>
    issues.within(child.startIndex, () => keep(child, issues)),
  );
  relink(parent);
  parent.children.forEach((child) => {
    if (!isTag(child)) return;
    issues.within(child.startIndex, () => cleanAttributes(child, sources, ctx, issues));
    sanitize(child, sources, ctx, issues);
  });
}
