import { describe, expect, it } from "vitest";
import type { AppCommand } from "./commands";
import { nativeMenus, windowTitle, type NativeMenuLabels } from "./nativeMenus";

const labels: NativeMenuLabels = {
  app: "TTB",
  menus: { file: "File", edit: "Edit", view: "View", help: "Help" },
  cut: "Cut",
  copy: "Copy",
  paste: "Paste",
  selectAll: "Select all",
  hide: "Hide",
  quit: "Quit",
};

const run = () => undefined;
const commands: AppCommand[] = [
  { id: "new", menu: "file", label: "New", nativeShortcut: "CmdOrCtrl+N", run },
  { id: "r1", menu: "file", label: "A", submenu: "Recent", run },
  { id: "r2", menu: "file", label: "B", submenu: "Recent", run },
  { id: "close", menu: "file", label: "Close", separated: true, run },
  { id: "undo", menu: "edit", label: "Undo", shortcut: "CmdOrCtrl+Z", disabled: true, run },
];

describe("native menus", () => {
  it("builds File and Edit with submenus, separators and the OS's own items", () => {
    const [file, edit, ...rest] = nativeMenus(commands, labels, false);
    expect(rest).toEqual([]);
    expect(file).toEqual({
      label: "File",
      items: [
        { kind: "item", id: "new", label: "New", enabled: true, accelerator: "CmdOrCtrl+N" },
        {
          kind: "submenu",
          label: "Recent",
          items: [
            { kind: "item", id: "r1", label: "A", enabled: true },
            { kind: "item", id: "r2", label: "B", enabled: true },
          ],
        },
        { kind: "separator" },
        { kind: "item", id: "close", label: "Close", enabled: true },
        { kind: "separator" },
        { kind: "standard", item: "quit", label: "Quit" },
      ],
    });
    expect(edit!.items[0]).toEqual({
      kind: "item",
      id: "undo",
      label: "Undo",
      enabled: false,
      accelerator: "CmdOrCtrl+Z",
    });
    expect(edit!.items.slice(2).map((e) => e.kind === "standard" && e.item)).toEqual([
      "cut",
      "copy",
      "paste",
      "selectAll",
    ]);
  });

  it("puts Hide and Quit in the app menu on a Mac", () => {
    const menus = nativeMenus(commands, labels, true);
    expect(menus.map((m) => m.label)).toEqual(["TTB", "File", "Edit"]);
    expect(menus[1]!.items.at(-1)).toEqual({
      kind: "item",
      id: "close",
      label: "Close",
      enabled: true,
    });
  });

  it("titles the window with the project, its folder and a dot until saved", () => {
    expect(windowTitle("TTB")).toBe("TTB");
    expect(windowTitle("TTB", { name: "Spells", path: "/home/me/Spells", status: "saved" })).toBe(
      "Spells — /home/me/Spells — TTB",
    );
    expect(windowTitle("TTB", { name: "Spells", path: undefined, status: "pending" })).toBe(
      "● Spells — TTB",
    );
  });
});
