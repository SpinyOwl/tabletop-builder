import { afterEach, describe, expect, it } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useTheme } from "./theme";

afterEach(() => localStorage.clear());

describe("useTheme", () => {
  it("follows the system by default and applies a chosen theme", () => {
    const { result } = renderHook(() => useTheme());
    expect(result.current.theme).toBe("auto");
    expect(document.documentElement.hasAttribute("data-theme")).toBe(false);
    act(() => result.current.setTheme("dark"));
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(localStorage.getItem("ttb:theme")).toBe("dark");
    act(() => result.current.setTheme("auto"));
    expect(document.documentElement.hasAttribute("data-theme")).toBe(false);
  });

  it("ignores an unknown saved value", () => {
    localStorage.setItem("ttb:theme", "neon");
    expect(renderHook(() => useTheme()).result.current.theme).toBe("auto");
  });
});
