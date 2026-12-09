import { describe, expect, it } from "vitest";
import { closeTab, cycleTab, openTab, type Tab } from "./tabs";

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
});
