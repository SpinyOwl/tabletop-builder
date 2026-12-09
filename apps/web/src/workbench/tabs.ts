import type { Project, ResourceRef } from "@ttb/core";
import type { MessageKey } from "../i18n/messages";
import { resourceTabAt, resourceTabPath } from "../resources/resourceTabs";

/** An open editor: its path inside the project ("" is the overview, "c/<id>", "resources/icons"). */
export interface Tab {
  path: string;
  /** A preview tab is replaced by the next resource opened with a single click. */
  pinned: boolean;
}

/** Shows a path in a tab: reuses its tab, else takes the preview slot, else adds one. */
export function openTab(tabs: readonly Tab[], path: string, pin: boolean): Tab[] {
  if (tabs.some((t) => t.path === path)) {
    return tabs.map((t) => (t.path === path ? { ...t, pinned: t.pinned || pin } : t));
  }
  const tab = { path, pinned: pin };
  const preview = tabs.findIndex((t) => !t.pinned);
  if (preview < 0) return [...tabs, tab];
  return tabs.map((t, i) => (i === preview ? tab : t));
}

/** Closes a tab; when it was the active one, says which neighbour to show next. */
export function closeTab(
  tabs: readonly Tab[],
  path: string,
  active: string,
): { tabs: Tab[]; next: string | undefined } {
  const i = tabs.findIndex((t) => t.path === path);
  const rest = tabs.filter((t) => t.path !== path);
  if (path !== active) return { tabs: rest, next: undefined };
  const neighbour = rest[Math.min(i, rest.length - 1)];
  return { tabs: rest, next: neighbour?.path ?? "" };
}

/** The tab after (or before) the active one, wrapping around. */
export function cycleTab(tabs: readonly Tab[], active: string, step: 1 | -1): string | undefined {
  if (tabs.length === 0) return undefined;
  const i = tabs.findIndex((t) => t.path === active);
  return tabs[(i + step + tabs.length) % tabs.length]!.path;
}

type Translate = (key: MessageKey) => string;

/** Title of the editor at a project path, or undefined when it no longer exists. */
export function tabTitle(project: Project, path: string, t: Translate): string | undefined {
  if (path === "") return t("workbench.overview");
  const resources = resourceTabAt(path);
  if (resources) return t(`tree.${resources}`);
  const id = /^c\/(.+)$/.exec(path)?.[1];
  return project.components.find((c) => c.id === id)?.name;
}

/** Tab path of the editor for a resource, for the kinds that have one. */
export function editorPath(ref: ResourceRef): string | undefined {
  if (ref.kind === "component") return `c/${ref.id}`;
  return resourceTabPath(ref.kind);
}
