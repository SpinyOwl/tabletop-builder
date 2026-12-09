import type { ResourceKind } from "@ttb/core";

/** Project-wide resources edited on their own tab, by tab name. */
export const RESOURCE_TABS = ["variables", "icons", "keywords"] as const;
export type ResourceTab = (typeof RESOURCE_TABS)[number];

const TAB_OF_KIND: Partial<Record<ResourceKind, ResourceTab>> = {
  variable: "variables",
  icon: "icons",
  keyword: "keywords",
};

/** Tab path that edits resources of a kind, for the kinds edited on a resource tab. */
export function resourceTabPath(kind: ResourceKind): string | undefined {
  const tab = TAB_OF_KIND[kind];
  return tab && `resources/${tab}`;
}

/** Resource tab shown at a project path, if the path is one. */
export function resourceTabAt(path: string): ResourceTab | undefined {
  const name = /^resources\/(\w+)$/.exec(path)?.[1];
  return RESOURCE_TABS.find((tab) => tab === name);
}
