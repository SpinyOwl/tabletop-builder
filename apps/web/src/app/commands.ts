import { useEffect } from "react";
import { create } from "zustand";
import type { LucideIcon } from "lucide-react";

/** The app menus, in menu bar order. */
export const MENUS = ["file", "edit", "view", "help"] as const;
export type MenuId = (typeof MENUS)[number];

/**
 * One command of the app menu: the web ☰ menu, the desktop's native menu and
 * the Ctrl+K palette are all built from the same list.
 */
export interface AppCommand {
  id: string;
  menu: MenuId;
  label: string;
  /** Shown in the palette; commands without one use a generic icon. */
  icon?: LucideIcon;
  /**
   * Accelerator (Tauri syntax, e.g. "CmdOrCtrl+Shift+Z") the app handles on
   * every platform.
   */
  shortcut?: string;
  /** Accelerator only the native menu has: a browser keeps such keys for itself. */
  nativeShortcut?: string;
  /** Items with the same submenu label sit together in a submenu (e.g. recent folders). */
  submenu?: string;
  /** Draws a separator above the command. */
  separated?: boolean;
  disabled?: boolean;
  /** Menu only: the palette leaves it out. */
  menuOnly?: boolean;
  run(): unknown;
}

interface CommandsState {
  /** Commands by the part of the app that registered them. */
  sources: Record<string, readonly AppCommand[]>;
  set(source: string, commands: readonly AppCommand[]): void;
  remove(source: string): void;
}

export const useCommands = create<CommandsState>()((set) => ({
  sources: {},
  set: (source, commands) => set((s) => ({ sources: { ...s.sources, [source]: commands } })),
  remove: (source) =>
    set((s) => {
      const { [source]: _gone, ...rest } = s.sources;
      return { sources: rest };
    }),
}));

/** Adds `commands` to the menu while the calling component is mounted. */
export function useRegisterCommands(source: string, commands: readonly AppCommand[]) {
  useEffect(() => {
    useCommands.getState().set(source, commands);
  }, [source, commands]);
  useEffect(() => () => useCommands.getState().remove(source), [source]);
}

/** Every registered command, menu by menu, each menu in registration order. */
export function menuCommands(sources: CommandsState["sources"]): AppCommand[] {
  const all = Object.values(sources).flat();
  return MENUS.flatMap((menu) => all.filter((c) => c.menu === menu));
}

const isMac = () => typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);

/** An accelerator as people read it: "Ctrl+Shift+Z", or "⌘+Shift+Z" on a Mac. */
export function shortcutLabel(accelerator: string): string {
  return accelerator.replace("CmdOrCtrl", isMac() ? "⌘" : "Ctrl");
}
