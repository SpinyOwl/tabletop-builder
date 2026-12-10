import { describe, expect, it } from "vitest";
import { createProject } from "@ttb/core";
import { closeTab, cycleTab, editorPath, openTab, resourceAt, tabTitle, type Tab } from "./tabs";

const tab = (path: string, pinned = true): Tab => ({ path, pinned });

describe("tabs", () => {
  it("replaces the preview tab and keeps pinned ones", () => {
    const tabs = [tab(""), tab("c/a", false)];
    expect(openTab(tabs, "c/b", false)).toEqual([tab(""), tab("c/b", false)]);
    expect(openTab(tabs, "c/b", true)).toEqual([tab(""), tab("c/b")]);
    expect(openTab([tab("")], "c/b", false)).toEqual([tab(""), tab("c/b", false)]);
  });

  it("reuses an open tab and pins it on request", () => {
    const tabs = [tab("c/a", false)];
    expect(openTab(tabs, "c/a", false)).toEqual(tabs);
    expect(openTab(tabs, "c/a", true)).toEqual([tab("c/a")]);
    expect(openTab([tab("c/a")], "c/a", false)).toEqual([tab("c/a")]);
  });

  it("closes a tab and picks the neighbour when it was active", () => {
    const tabs = [tab(""), tab("c/a"), tab("c/b")];
    expect(closeTab(tabs, "c/a", "c/a")).toEqual({ tabs: [tab(""), tab("c/b")], next: "c/b" });
    expect(closeTab(tabs, "c/b", "c/b").next).toBe("c/a");
    expect(closeTab(tabs, "c/b", "").next).toBeUndefined();
    expect(closeTab([tab("c/a")], "c/a", "c/a")).toEqual({ tabs: [], next: "" });
  });

  it("cycles through tabs both ways", () => {
    const tabs = [tab(""), tab("c/a"), tab("c/b")];
    expect(cycleTab(tabs, "c/b", 1)).toBe("");
    expect(cycleTab(tabs, "", -1)).toBe("c/b");
    expect(cycleTab([], "", 1)).toBeUndefined();
  });

  it("maps resources to their editor paths and back", () => {
    expect(editorPath({ kind: "table", id: "t1" })).toBe("t/t1");
    expect(editorPath({ kind: "component", id: "c1" })).toBe("c/c1");
    expect(editorPath({ kind: "deck", id: "d1" })).toBe("d/d1");
    expect(editorPath({ kind: "printProfile", id: "p1" })).toBe("p/p1");
    expect(resourceAt("t/t1")).toEqual({ kind: "table", id: "t1" });
    expect(resourceAt("c/c1/extra")).toEqual({ kind: "component", id: "c1" });
    expect(resourceAt("resources/icons")).toBeUndefined();
  });

  it("titles a table tab with the table name", () => {
    const project = createProject("Spells", "deck");
    const table = project.tables[0]!;
    const t = (key: string) => key;
    expect(tabTitle(project, `t/${table.id}`, t)).toBe(table.name);
    expect(tabTitle(project, "t/missing", t)).toBeUndefined();
  });

  it("titles a play tab with the played component", () => {
    const project = createProject("Heroes", "dial");
    const card = project.components[0]!;
    expect(tabTitle(project, `play/${card.id}`, (key) => key)).toBe("play.title · Hero");
    expect(tabTitle(project, "play/missing", (key) => key)).toBeUndefined();
  });

  it("titles a deck tab with the deck name", () => {
    const project = createProject("Spells", "deck");
    const deck = project.decks[0]!;
    expect(tabTitle(project, `d/${deck.id}`, (key) => key)).toBe(deck.name);
  });

  it("titles the translations tab", () => {
    expect(tabTitle(createProject("Spells"), "translations", (key) => key)).toBe(
      "translations.title",
    );
  });
});
