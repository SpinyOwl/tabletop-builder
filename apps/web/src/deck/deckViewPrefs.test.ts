import { afterEach, describe, expect, it } from "vitest";
import { act, renderHook } from "@testing-library/react";
import {
  clampSize,
  DEFAULT_PREFS,
  parsePrefs,
  sizeForWindow,
  useDeckViewPrefs,
} from "./deckViewPrefs";

afterEach(() => localStorage.clear());

describe("deck view prefs", () => {
  it("falls back to the defaults for missing or broken data", () => {
    expect(parsePrefs(null)).toEqual(DEFAULT_PREFS);
    expect(parsePrefs("{not json")).toEqual(DEFAULT_PREFS);
    expect(parsePrefs('{"side":"edge","size":"big"}')).toEqual(DEFAULT_PREFS);
  });

  it("keeps a known side and clamps the size", () => {
    expect(parsePrefs('{"side":"both","size":1000}')).toEqual({
      ...DEFAULT_PREFS,
      side: "both",
      size: 300,
    });
    expect(clampSize(10)).toBe(96);
    expect(clampSize(150.4)).toBe(150);
  });

  it("sizes cards by the window until the user picks a size", () => {
    expect(sizeForWindow(1280)).toBe(150);
    expect(sizeForWindow(2560)).toBe(256);
    expect(parsePrefs(null, 256).size).toBe(256);
    expect(parsePrefs('{"size":120}', 256).size).toBe(120);
  });

  it("stacks copies by default and keeps the chosen columns", () => {
    expect(DEFAULT_PREFS.stacked).toBe(true);
    const parsed = parsePrefs('{"stacked":false,"sortBy":"c1","groupBy":7}');
    expect(parsed).toMatchObject({ stacked: false, sortBy: "c1", groupBy: null });
  });

  it("remembers the prefs per deck", () => {
    const first = renderHook(() => useDeckViewPrefs("d1"));
    act(() => first.result.current[1]({ side: "back" }));
    expect(first.result.current[0]).toEqual({ ...DEFAULT_PREFS, side: "back" });
    expect(renderHook(() => useDeckViewPrefs("d1")).result.current[0].side).toBe("back");
    expect(renderHook(() => useDeckViewPrefs("d2")).result.current[0].side).toBe("face");
  });
});
