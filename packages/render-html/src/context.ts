import type { Project } from "@ttb/core";
import type { RenderContext } from "@ttb/render-svg";

/** What markup bindings read on one card: the same lookups as visual text. */
export type MarkupContext = Pick<
  RenderContext,
  "resolveField" | "translate" | "evaluate" | "icons" | "keywords" | "locale" | "assetHref"
>;

/** Project resources a markup can point at by name. */
export type MarkupSources = Pick<Project, "stylesheets" | "assets">;

export type MarkupIssueKind =
  "droppedTag" | "droppedAttribute" | "externalResource" | "missingStylesheet" | "missingAsset";

/** Something removed or not found while preparing markup; `detail` names it. */
export interface MarkupIssue {
  kind: MarkupIssueKind;
  detail: string;
  /** Offset in the markup source of the tag it is about, when it came from one. */
  at?: number | undefined;
}

/** Collects issues once per kind and detail, each at the tag being looked at. */
export class IssueList {
  private readonly seen = new Set<string>();
  private place: number | undefined;
  readonly items: MarkupIssue[] = [];

  /** Runs `look`, placing the issues it adds at the tag starting at `at` (if it has a place). */
  within<T>(at: number | null, look: () => T): T {
    const outer = this.place;
    this.place = at ?? outer;
    try {
      return look();
    } finally {
      this.place = outer;
    }
  }

  add(kind: MarkupIssueKind, detail: string): void {
    const key = `${kind}\u0000${detail}`;
    if (this.seen.has(key)) return;
    this.seen.add(key);
    this.items.push(this.place === undefined ? { kind, detail } : { kind, detail, at: this.place });
  }
}
