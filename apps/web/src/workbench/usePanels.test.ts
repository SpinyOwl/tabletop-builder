import { afterEach, describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { usePanels } from "./usePanels";

/** A window `width` px wide, answering max-width media queries. */
function windowWidth(width: number) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: width <= Number(/max-width: (\d+)px/.exec(query)?.[1] ?? Infinity),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
}

afterEach(() => {
  localStorage.clear();
  vi.unstubAllGlobals();
});

describe("usePanels", () => {
  it("docks both panels on a wide window and remembers closing them", () => {
    windowWidth(1440);
    const { result, unmount } = renderHook(() => usePanels("/p/1"));
    expect(result.current.explorer).toMatchObject({ open: true, drawer: false });
    expect(result.current.properties).toMatchObject({ open: true, drawer: false });
    act(() => result.current.properties.toggle());
    unmount();
    expect(renderHook(() => usePanels("/p/1")).result.current.properties.open).toBe(false);
  });

  it("turns the properties into a closed drawer below 1280 and the tree below 1100", () => {
    windowWidth(1180);
    expect(renderHook(() => usePanels("/p/1")).result.current).toMatchObject({
      explorer: { open: true, drawer: false },
      properties: { open: false, drawer: true },
    });
    windowWidth(1024);
    expect(renderHook(() => usePanels("/p/1")).result.current).toMatchObject({
      explorer: { open: false, drawer: true },
      properties: { open: false, drawer: true },
    });
  });

  it("closes the tree drawer once another resource opens", () => {
    windowWidth(1024);
    const { result, rerender } = renderHook(({ at }) => usePanels(at), {
      initialProps: { at: "/p/1" },
    });
    act(() => result.current.explorer.toggle());
    expect(result.current.explorer.open).toBe(true);
    rerender({ at: "/p/1/c/2" });
    expect(result.current.explorer.open).toBe(false);
  });

  it("toggles the tree with Ctrl+B and the properties with Ctrl+Alt+B", () => {
    windowWidth(1024);
    const { result } = renderHook(() => usePanels("/p/1"));
    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "b", ctrlKey: true }));
    });
    expect(result.current.explorer.open).toBe(true);
    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "b", ctrlKey: true, altKey: true }));
    });
    expect(result.current.properties.open).toBe(true);
  });
});
