import type { HtmlNode, Project } from "@ttb/core";
import type { RenderContext, SvgEl } from "@ttb/render-svg";
import type { MarkupIssue } from "./context";
import type { HtmlEngine, HtmlRenderRequest } from "./engine/types";
import { prepareMarkup } from "./prepare";

/** Project parts html nodes read: their markup, linked stylesheets and assets. */
export type HtmlProject = Pick<Project, "markups" | "stylesheets" | "assets">;

/** Something wrong with one html block, for the problems list. */
export interface HtmlBlockIssue {
  node: string;
  markup: string | undefined;
  issue: MarkupIssue | { kind: "overflow" | "missingMarkup" | "engineError"; detail: string };
}

/** FNV-1a, 32-bit, as hex: a short id for a block's content. */
function hash(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16);
}

/**
 * HTML blocks of rendered cards. The SVG render is synchronous and the
 * engine is not, so drawing takes two passes: render once (lookup notes the
 * blocks it can't draw yet), `drawPending()`, render again.
 * Blocks are cached by their filled content, so equal blocks draw once.
 */
export class HtmlBlocks {
  private readonly drawn = new Map<string, SvgEl>();
  private readonly pending = new Map<string, HtmlRenderRequest>();
  private readonly found = new Map<string, HtmlBlockIssue>();
  /** The node that first asked for each block, to name it in problems. */
  private readonly owners = new Map<string, HtmlNode>();

  constructor(
    private readonly project: HtmlProject,
    private readonly engine: HtmlEngine,
  ) {}

  /** For RenderContext.htmlBlock. */
  readonly lookup = (node: HtmlNode, ctx: RenderContext): SvgEl | undefined => {
    const markup = this.project.markups.find((m) => m.id === node.markup);
    if (!markup) {
      if (node.markup) this.report(node, { kind: "missingMarkup", detail: node.markup });
      return undefined;
    }
    const prepared = prepareMarkup(markup.html, this.project, ctx, node.vars);
    for (const issue of prepared.issues) this.report(node, issue);
    const content = JSON.stringify([prepared.html, prepared.css, node.w, node.h]);
    const key = hash(content) + content.length.toString(16);
    const drawn = this.drawn.get(key);
    if (drawn) return drawn;
    if (!this.owners.has(key)) this.owners.set(key, node);
    this.pending.set(key, {
      html: prepared.html,
      css: prepared.css,
      width: node.w,
      height: node.h,
      idPrefix: `h${key}_`,
    });
    return undefined;
  };

  get pendingCount(): number {
    return this.pending.size;
  }

  /** Draws every block the last render asked for. */
  async drawPending(): Promise<void> {
    const requests = [...this.pending];
    this.pending.clear();
    for (const [key, request] of requests) {
      try {
        const result = await this.engine.render(request);
        this.drawn.set(key, result.content);
        if (result.overflow) this.reportKey(key, { kind: "overflow", detail: "" });
      } catch (error) {
        this.reportKey(key, { kind: "engineError", detail: String(error) });
      }
    }
  }

  get issues(): HtmlBlockIssue[] {
    return [...this.found.values()];
  }

  private report(node: HtmlNode, issue: HtmlBlockIssue["issue"]): void {
    const id = `${node.id}|${issue.kind}|${issue.detail}`;
    this.found.set(id, { node: node.id, markup: node.markup, issue });
  }

  private reportKey(key: string, issue: HtmlBlockIssue["issue"]): void {
    const node = this.owners.get(key);
    if (node) this.report(node, issue);
  }
}
