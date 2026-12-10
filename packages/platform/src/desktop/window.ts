import { Menu, MenuItem, PredefinedMenuItem, Submenu } from "@tauri-apps/api/menu";
import { getCurrentWindow } from "@tauri-apps/api/window";
import type { AppWindow, NativeMenuEntry, StandardMenuItem } from "../index";

const STANDARD = {
  cut: "Cut",
  copy: "Copy",
  paste: "Paste",
  selectAll: "SelectAll",
  hide: "Hide",
  quit: "Quit",
} as const satisfies Record<StandardMenuItem, string>;

type Built = MenuItem | PredefinedMenuItem | Submenu;

function build(entry: NativeMenuEntry, onItem: (id: string) => void): Promise<Built> {
  switch (entry.kind) {
    case "item":
      return MenuItem.new({
        id: entry.id,
        text: entry.label,
        enabled: entry.enabled,
        ...(entry.accelerator && { accelerator: entry.accelerator }),
        action: onItem,
      });
    case "standard":
      // GTK and Windows menus have no working predefined Quit: close the window instead.
      if (entry.item === "quit" && !/Mac/.test(navigator.userAgent)) {
        return MenuItem.new({
          text: entry.label,
          accelerator: "CmdOrCtrl+Q",
          action: () => void getCurrentWindow().close(),
        });
      }
      return PredefinedMenuItem.new({ item: STANDARD[entry.item], text: entry.label });
    case "separator":
      return PredefinedMenuItem.new({ item: "Separator" });
    case "submenu":
      return buildSubmenu(entry.label, entry.items, onItem);
  }
}

async function buildSubmenu(
  label: string,
  entries: readonly NativeMenuEntry[],
  onItem: (id: string) => void,
): Promise<Submenu> {
  const items = await Promise.all(entries.map((entry) => build(entry, onItem)));
  return Submenu.new({ text: label, items });
}

/** The Tauri window: its title and its menu bar, built with Tauri's menu API. */
export const tauriWindow: AppWindow = {
  async setMenu(menus, onItem) {
    const items = await Promise.all(menus.map((m) => buildSubmenu(m.label, m.items, onItem)));
    const menu = await Menu.new({ items });
    await menu.setAsAppMenu();
  },
  setTitle: (title) => getCurrentWindow().setTitle(title),
};
