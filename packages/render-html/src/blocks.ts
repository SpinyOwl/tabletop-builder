import type { HtmlNode, Project } from "@ttb/core";
import type { RenderContext, SvgEl } from "@ttb/render-svg";
import type { MarkupIssue } from "./context";
import type { HtmlEngine, HtmlRenderRequest, LayoutBox } from "./engine/types";
import { locateOverflow, locateSource, type Point } from "./locate";
import { prepareMarkup } from "./prepare";

/** Project parts html nodes read: their markup, linked stylesheets and assets. */
export type HtmlProject = Pick<Project, "markups" | "stylesheets" | "assets">;

/** Something wrong with one html block, for the problems list. */
export interface HtmlBlockIssue {
  node: string;
  markup: string | undefined;
  issue:
    | MarkupIssue
    | {
        kind: "overflow" | "missingMarkup" | "engineError";
        detail: string;
        at?: number | undefined;
      };
}

/** Drawn blocks kept before the cache starts over; live previews make many. */
const CACHE_LIMIT = 500;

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
  private readonly layouts = new Map<string, LayoutBox>();
  private readonly overflowTags = new Map<string, number | undefined>();
  private readonly pending = new Map<string, HtmlRenderRequest>();
  private readonly found = new Map<string, HtmlBlockIssue>();
  /** The node that first asked for each block, to name it in problems. */
  private readonly owners = new Map<string, HtmlNode>();
  /** Issues of each block's content, and the content each node showed last. */
  private readonly keyIssues = new Map<string, HtmlBlockIssue[]>();
  private readonly lastKey = new Map<string, string>();
  /** What each node showed last, prepared again with source positions on demand. */
  private readonly lastSource = new Map<string, () => string>();

  constructor(
    private project: HtmlProject,
    private readonly engine: HtmlEngine,
  ) {}

  /** Live previews keep one instance while the project is edited. */
  setProject(project: HtmlProject): void {
    this.project = project;
  }

  /** For RenderContext.htmlBlock. */
  readonly lookup = (node: HtmlNode, ctx: RenderContext): SvgEl | undefined => {
    const markup = this.project.markups.find((m) => m.id === node.markup);
    if (!markup) {
      if (node.markup) this.report(node, { kind: "missingMarkup", detail: node.markup });
      return undefined;
    }
    const project = this.project;
    const prepared = prepareMarkup(markup.html, project, ctx, node.vars);
    const content = JSON.stringify([prepared.html, prepared.css, node.w, node.h]);
    const key = hash(content) + content.length.toString(16);
    this.lastKey.set(node.id, key);
    this.lastSource.set(
      node.id,
      () => prepareMarkup(markup.html, project, ctx, node.vars, { sourcePositions: true }).html,
    );
    for (const issue of prepared.issues) this.report(node, issue, key);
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
    if (this.drawn.size + requests.length > CACHE_LIMIT) {
      this.drawn.clear();
      this.layouts.clear();
      this.overflowTags.clear();
    }
    for (const [key, request] of requests) {
      try {
        const result = await this.engine.render(request);
        this.drawn.set(key, result.content);
        this.layouts.set(key, result.layout);
        if (result.overflow) this.reportKey(key, { kind: "overflow", detail: "" });
      } catch (error) {
        this.reportKey(key, { kind: "engineError", detail: String(error) });
      }
    }
  }

  /** Every issue any render met, for the export's problems. */
  get issues(): HtmlBlockIssue[] {
    return [...this.found.values()];
  }

  /** Issues of what the node shows now, for a live preview; overflow names the tag it starts in. */
  currentIssues(nodeId: string): HtmlBlockIssue[] {
    const key = this.lastKey.get(nodeId);
    const issues = (key && this.keyIssues.get(key)) || [];
    return issues.map((found) =>
      found.issue.kind === "overflow"
        ? { ...found, issue: { ...found.issue, at: this.overflowAt(nodeId) } }
        : found,
    );
  }

  /**
   * The offset in the markup source of the tag a node's drawing shows at a
   * point (mm from the block's corner), once that drawing is done.
   */
  locate(nodeId: string, point: Point): number | undefined {
    const key = this.lastKey.get(nodeId);
    const layout = key && this.layouts.get(key);
    const source = this.lastSource.get(nodeId);
    return layout && source ? locateSource(source(), layout, point) : undefined;
  }

  /** Where the overflow starts in the node's markup source, worked out once per drawing. */
  private overflowAt(nodeId: string): number | undefined {
    const key = this.lastKey.get(nodeId)!;
    if (!this.overflowTags.has(key)) {
      const layout = this.layouts.get(key);
      const source = this.lastSource.get(nodeId);
      this.overflowTags.set(key, layout && source && locateOverflow(source(), layout));
    }
    return this.overflowTags.get(key);
  }

  private report(node: HtmlNode, issue: HtmlBlockIssue["issue"], key?: string): void {
    const found = { node: node.id, markup: node.markup, issue };
    const id = `${node.id}|${issue.kind}|${issue.detail}`;
    this.found.set(id, found);
    if (!key) return;
    const list = this.keyIssues.get(key) ?? [];
    if (!list.some((i) => i.issue.kind === issue.kind && i.issue.detail === issue.detail)) {
      this.keyIssues.set(key, [...list, found]);
    }
  }

  private reportKey(key: string, issue: HtmlBlockIssue["issue"]): void {
    const node = this.owners.get(key);
    if (node) this.report(node, issue, key);
  }
}
