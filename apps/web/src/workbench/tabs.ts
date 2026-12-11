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

/** Path of the Translations tab (every project text, S13). */
export const TRANSLATIONS_TAB = "translations";

/** Path prefix of the kinds edited one resource per tab: "c/<id>", "t/<id>", "m/<id>"… */
const EDITOR_PREFIXES = {
  component: "c",
  table: "t",
  deck: "d",
  printProfile: "p",
  markup: "m",
  stylesheet: "s",
} as const;
type EditedKind = keyof typeof EDITOR_PREFIXES;

const PREFIX_KINDS = new Map<string, EditedKind>(
  Object.entries(EDITOR_PREFIXES).map(([kind, prefix]) => [prefix, kind as EditedKind]),
);

/** The resource a tab path edits on its own, e.g. "t/abc" → table abc. */
export function resourceAt(path: string): { kind: EditedKind; id: string } | undefined {
  const match = /^([a-z]+)\/([^/]+)/.exec(path);
  if (!match) return undefined;
  const kind = PREFIX_KINDS.get(match[1]!);
  return kind && { kind, id: match[2]! };
}

function editedList(project: Project, kind: EditedKind): readonly { id: string; name: string }[] {
  if (kind === "table") return project.tables;
  if (kind === "deck") return project.decks;
  if (kind === "printProfile") return project.printProfiles;
  if (kind === "markup") return project.markups;
  if (kind === "stylesheet") return project.stylesheets;
  return project.components;
}

/** Play of a component: "play/<component id>". */
const PLAY_PATH = /^play\/([^/]+)/;

/** True for the Play tab of a component. */
export function isPlayTab(path: string): boolean {
  return PLAY_PATH.test(path);
}

/** Title of the editor at a project path, or undefined when it no longer exists. */
export function tabTitle(project: Project, path: string, t: Translate): string | undefined {
  if (path === "") return t("workbench.overview");
  const played = PLAY_PATH.exec(path);
  if (played) {
    const component = project.components.find((c) => c.id === played[1]);
    return component && `${t("play.title")} · ${component.name}`;
  }
  if (path === TRANSLATIONS_TAB) return t("translations.title");
  const resources = resourceTabAt(path);
  if (resources) return t(`tree.${resources}`);
  const ref = resourceAt(path);
  return ref && editedList(project, ref.kind).find((x) => x.id === ref.id)?.name;
}

/** Tab path of the editor for a resource, for the kinds that have one. */
export function editorPath(ref: ResourceRef): string | undefined {
  if (ref.kind in EDITOR_PREFIXES) return `${EDITOR_PREFIXES[ref.kind as EditedKind]}/${ref.id}`;
  return resourceTabPath(ref.kind);
}

/** Path of the work area inside the project, as tabs store it. */
export function activePath(pathname: string, projectId: string): string {
  return pathname.slice(`/p/${projectId}`.length).replace(/^\/|\/$/g, "");
}
