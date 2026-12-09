import { afterEach, describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { resolveTheme, useTheme } from "./theme";

type Listener = () => void;

function mockSystem(dark: boolean) {
  const listeners = new Set<Listener>();
  const query = {
    matches: dark,
    addEventListener: (_: string, fn: Listener) => listeners.add(fn),
    removeEventListener: (_: string, fn: Listener) => listeners.delete(fn),
  };
  vi.stubGlobal("matchMedia", () => query);
  return {
    switchTo(next: boolean) {
      query.matches = next;
      listeners.forEach((fn) => fn());
    },
  };
}

afterEach(() => {
  localStorage.clear();
  vi.unstubAllGlobals();
});

describe("resolveTheme", () => {
  it("keeps an explicit choice and asks the system for auto", () => {
    mockSystem(true);
    expect(resolveTheme("light")).toBe("light");
    expect(resolveTheme("auto")).toBe("dark");
  });
});

describe("useTheme", () => {
  it("resolves auto to the system theme and follows its changes", () => {
    const system = mockSystem(false);
    const { result } = renderHook(() => useTheme());
    expect(result.current.theme).toBe("auto");
    expect(document.documentElement.dataset.theme).toBe("light");
    act(() => system.switchTo(true));
    expect(document.documentElement.dataset.theme).toBe("dark");
  });

  it("applies and saves a chosen theme", () => {
    mockSystem(false);
    const { result } = renderHook(() => useTheme());
    act(() => result.current.setTheme("dark"));
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(localStorage.getItem("ttb:theme")).toBe("dark");
  });

  it("ignores an unknown saved value", () => {
    mockSystem(false);
    localStorage.setItem("ttb:theme", "neon");
    expect(renderHook(() => useTheme()).result.current.theme).toBe("auto");
  });
});
