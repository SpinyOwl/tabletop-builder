import { cloneNode, isTag, isText, type Element, type ParentNode } from "domhandler";
import { parseDocument } from "htmlparser2";
import type { MarkupContext } from "./context";
import { removeAttribute, replaceChild } from "./dom";
import { cssSafe, fillPlain, markupTextToHtml } from "./text";

const IF_ATTR = "data-if";
const REPEAT_ATTR = "data-repeat";
const REPEAT_INDEX = "$i";
const MAX_REPEAT = 200;
const FALSY = new Set(["", "false", "0", "null", "undefined", "NaN"]);

function evaluate(expr: string, ctx: MarkupContext): string | undefined {
  return ctx.evaluate?.({ kind: "expr", expr });
}

/** data-if keeps the element when the expression is true; without a card it stays. */
function shown(el: Element, ctx: MarkupContext): boolean {
  const expr = el.attribs[IF_ATTR];
  if (expr === undefined) return true;
  const value = evaluate(expr, ctx);
  return value === undefined || !FALSY.has(value.trim());
}

function repeatCount(expr: string, ctx: MarkupContext): number {
  const value = Number(evaluate(expr, ctx));
  return Number.isFinite(value) ? Math.max(0, Math.min(MAX_REPEAT, Math.floor(value))) : 1;
}

function withIndex(ctx: MarkupContext, index: number): MarkupContext {
  const resolveField = (name: string) =>
    name === REPEAT_INDEX ? String(index) : ctx.resolveField(name);
  return { ...ctx, resolveField };
}

function bindAttributes(el: Element, ctx: MarkupContext): void {
  removeAttribute(el, IF_ATTR);
  for (const [name, value] of Object.entries(el.attribs)) {
    el.attribs[name] = fillPlain(value, ctx, name === "style" ? cssSafe : undefined);
  }
}

/** Fills {{…}} in text, attributes and <style>, and applies data-if / data-repeat. */
export function bindChildren(parent: ParentNode, ctx: MarkupContext): void {
  for (const child of [...parent.children]) {
    if (isText(child)) {
      const parentName = isTag(parent) ? parent.name : "";
      if (parentName === "style") child.data = fillPlain(child.data, ctx, cssSafe);
      else replaceChild(parent, child, parseDocument(markupTextToHtml(child.data, ctx)).children);
    } else if (isTag(child)) {
      bindElement(parent, child, ctx);
    }
  }
}

function bindElement(parent: ParentNode, el: Element, ctx: MarkupContext): void {
  if (!shown(el, ctx)) {
    replaceChild(parent, el, []);
    return;
  }
  const repeat = el.attribs[REPEAT_ATTR];
  if (repeat === undefined) {
    bindAttributes(el, ctx);
    bindChildren(el, ctx);
    return;
  }
  removeAttribute(el, REPEAT_ATTR);
  const copies = Array.from({ length: repeatCount(repeat, ctx) }, (_, i) => {
    const copy = cloneNode(el, true);
    const copyCtx = withIndex(ctx, i + 1);
    bindAttributes(copy, copyCtx);
    bindChildren(copy, copyCtx);
    return copy;
  });
  replaceChild(parent, el, copies);
}
