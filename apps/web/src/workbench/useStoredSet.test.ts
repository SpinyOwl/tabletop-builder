import { afterEach, describe, expect, it } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useStoredSet } from "./useStoredSet";

afterEach(() => localStorage.clear());

describe("useStoredSet", () => {
  it("applies several toggles made in one event and stores the result", () => {
    const { result } = renderHook(() => useStoredSet("test.set", ["a"]));
    act(() => {
      const [, toggle] = result.current;
      toggle("b", true);
      toggle("c", true);
      toggle("a", false);
    });
    expect([...result.current[0]]).toEqual(["b", "c"]);
    expect(localStorage.getItem("ttb:test.set")).toBe('["b","c"]');
  });
});
