import type { NativeMenu, NativeMenuEntry } from "@ttb/platform";
import type { SaveStatus } from "../state/projectStore";
import { MENUS, type AppCommand, type MenuId } from "./commands";

/** Menu texts the native menu needs besides the commands' own labels. */
export interface NativeMenuLabels {
  app: string;
  menus: Record<MenuId, string>;
  cut: string;
  copy: string;
  paste: string;
  selectAll: string;
  hide: string;
  quit: string;
}

/** A command as a native menu item; both kinds of shortcut are bound here. */
function item(c: AppCommand): NativeMenuEntry {
  const accelerator = c.shortcut ?? c.nativeShortcut;
  return {
    kind: "item",
    id: c.id,
    label: c.label,
    enabled: !c.disabled,
    ...(accelerator && { accelerator }),
  };
}

/** One menu's entries: separators where asked, submenu items gathered under their submenu. */
function entries(commands: readonly AppCommand[]): NativeMenuEntry[] {
  const out: NativeMenuEntry[] = [];
  for (const c of commands) {
    if (c.separated && out.length) out.push({ kind: "separator" });
    if (!c.submenu) {
      out.push(item(c));
      continue;
    }
    const last = out.at(-1);
    if (last?.kind === "submenu" && last.label === c.submenu) last.items.push(item(c));
    else out.push({ kind: "submenu", label: c.submenu, items: [item(c)] });
  }
  return out;
}

/**
 * The desktop menu bar from the app commands: File / Edit / View / Help, with
 * the clipboard items the OS handles in Edit, Quit in File and, on a Mac, the
 * app menu first.
 */
export function nativeMenus(
  commands: readonly AppCommand[],
  labels: NativeMenuLabels,
  mac: boolean,
): NativeMenu[] {
  const extra: Record<MenuId, NativeMenuEntry[]> = {
    file: mac
      ? []
      : [{ kind: "separator" }, { kind: "standard", item: "quit", label: labels.quit }],
    edit: [
      { kind: "separator" },
      { kind: "standard", item: "cut", label: labels.cut },
      { kind: "standard", item: "copy", label: labels.copy },
      { kind: "standard", item: "paste", label: labels.paste },
      { kind: "standard", item: "selectAll", label: labels.selectAll },
    ],
    view: [],
    help: [],
  };
  const menus = MENUS.map((menu) => ({
    label: labels.menus[menu],
    items: [...entries(commands.filter((c) => c.menu === menu)), ...extra[menu]],
  })).filter((m) => m.items.length > 0);
  if (!mac) return menus;
  const appMenu: NativeMenu = {
    label: labels.app,
    items: [
      { kind: "standard", item: "hide", label: labels.hide },
      { kind: "separator" },
      { kind: "standard", item: "quit", label: labels.quit },
    ],
  };
  return [appMenu, ...menus];
}

const UNSAVED: readonly SaveStatus[] = ["pending", "saving", "error"];

/** "● Spells — /home/me/Spells — Tabletop Builder": project, its folder, the app; ● until saved. */
export function windowTitle(
  app: string,
  project?: { name: string; path?: string | undefined; status: SaveStatus },
): string {
  if (!project) return app;
  const parts = [project.name, project.path, app].filter(Boolean).join(" — ");
  return UNSAVED.includes(project.status) ? `● ${parts}` : parts;
}
