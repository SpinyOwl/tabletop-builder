import type { Project } from "@ttb/core";
import type { RenderContext } from "@ttb/render-svg";

/** What markup bindings read on one card: the same lookups as visual text. */
export type MarkupContext = Pick<
  RenderContext,
  "resolveField" | "translate" | "evaluate" | "icons" | "keywords" | "assetHref"
>;

/** Project resources a markup can point at by name. */
export type MarkupSources = Pick<Project, "stylesheets" | "assets">;

export type MarkupIssueKind =
  "droppedTag" | "droppedAttribute" | "externalResource" | "missingStylesheet" | "missingAsset";

/** Something removed or not found while preparing markup; `detail` names it. */
export interface MarkupIssue {
  kind: MarkupIssueKind;
  detail: string;
}

/** Collects issues once per kind and detail. */
export class IssueList {
  private readonly seen = new Set<string>();
  readonly items: MarkupIssue[] = [];

  add(kind: MarkupIssueKind, detail: string): void {
    const key = `${kind}\u0000${detail}`;
    if (this.seen.has(key)) return;
    this.seen.add(key);
    this.items.push({ kind, detail });
  }
}
