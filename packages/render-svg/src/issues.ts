import type { SvgEl } from "./el";

/** Something wrong in a drawn component, found on the node it belongs to. */
export interface RenderIssue {
  kind: "overflow" | "missingImage";
  node: string;
}

function issueAt(el: SvgEl): RenderIssue["kind"] | undefined {
  if (el.attrs["data-overflow"] === "true") return "overflow";
  if (el.attrs["data-missing"] === "image") return "missingImage";
  return undefined;
}

/**
 * Text that does not fit and images with no file in an editor render
 * (`target: "editor"`, which marks both), once per node and kind.
 */
export function renderIssues(svg: SvgEl): RenderIssue[] {
  const found = new Map<string, RenderIssue>();
  const visit = (el: SvgEl, node: string | undefined) => {
    const id = el.attrs["data-node-id"];
    const owner = typeof id === "string" ? id : node;
    const kind = issueAt(el);
    if (kind && owner !== undefined) found.set(`${kind}:${owner}`, { kind, node: owner });
    for (const child of el.children) if (typeof child !== "string") visit(child, owner);
  };
  visit(svg, undefined);
  return [...found.values()];
}
