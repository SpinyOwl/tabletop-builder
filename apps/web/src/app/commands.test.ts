import { describe, expect, it } from "vitest";
import { menuCommands, shortcutLabel, useCommands, type AppCommand } from "./commands";

const cmd = (id: string, menu: AppCommand["menu"]): AppCommand => ({
  id,
  menu,
  label: id,
  run: () => undefined,
});

describe("app commands", () => {
  it("orders commands by menu, then by registration", () => {
    const { set, remove } = useCommands.getState();
    set("workbench", [cmd("undo", "edit"), cmd("export", "file")]);
    set("app", [cmd("about", "help"), cmd("new", "file")]);
    expect(menuCommands(useCommands.getState().sources).map((c) => c.id)).toEqual([
      "export",
      "new",
      "undo",
      "about",
    ]);
    remove("workbench");
    expect(menuCommands(useCommands.getState().sources).map((c) => c.id)).toEqual(["new", "about"]);
    remove("app");
  });

  it("reads accelerators as people do", () => {
    expect(shortcutLabel("CmdOrCtrl+Shift+Z")).toBe("Ctrl+Shift+Z");
  });
});
