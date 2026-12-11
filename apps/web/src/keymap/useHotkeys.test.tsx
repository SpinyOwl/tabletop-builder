import { cleanup, fireEvent, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useKeymap } from "./keymapStore";
import { useHotkeys } from "./useHotkeys";

afterEach(() => {
  cleanup();
  useKeymap.getState().replaceAll({});
});

describe("useHotkeys", () => {
  it("runs the action of the pressed shortcut", () => {
    const palette = vi.fn();
    renderHook(() => useHotkeys({ "app.palette": palette }));
    fireEvent.keyDown(window, { key: "k", code: "KeyK", ctrlKey: true });
    expect(palette).toHaveBeenCalledOnce();
  });

  it("follows a rebinding at once", () => {
    const palette = vi.fn();
    renderHook(() => useHotkeys({ "app.palette": palette }));
    useKeymap.getState().setKeys("app.palette", ["F1"]);
    fireEvent.keyDown(window, { key: "k", code: "KeyK", ctrlKey: true });
    fireEvent.keyDown(window, { key: "F1", code: "F1" });
    expect(palette).toHaveBeenCalledOnce();
  });

  it("lets text fields keep plain keys, or every key when asked", () => {
    const palette = vi.fn();
    const input = document.body.appendChild(document.createElement("input"));
    useKeymap.getState().setKeys("app.palette", ["F1"]);
    const { rerender } = renderHook(
      ({ mode }: { mode: "withModifier" | "none" }) =>
        useHotkeys({ "app.palette": palette }, { inTextFields: mode }),
      { initialProps: { mode: "withModifier" } },
    );
    fireEvent.keyDown(input, { key: "F1", code: "F1" });
    expect(palette).not.toHaveBeenCalled();
    useKeymap.getState().setKeys("app.palette", ["CmdOrCtrl+K"]);
    fireEvent.keyDown(input, { key: "k", code: "KeyK", ctrlKey: true });
    expect(palette).toHaveBeenCalledOnce();
    rerender({ mode: "none" });
    fireEvent.keyDown(input, { key: "k", code: "KeyK", ctrlKey: true });
    expect(palette).toHaveBeenCalledOnce();
    input.remove();
  });

  it("does nothing while disabled", () => {
    const palette = vi.fn();
    renderHook(() => useHotkeys({ "app.palette": palette }, { enabled: false }));
    fireEvent.keyDown(window, { key: "k", code: "KeyK", ctrlKey: true });
    expect(palette).not.toHaveBeenCalled();
  });
});

describe("a handler that declines", () => {
  it("leaves the key press to others", () => {
    renderHook(() => useHotkeys({ "app.palette": () => false }));
    const event = new KeyboardEvent("keydown", {
      key: "k",
      code: "KeyK",
      ctrlKey: true,
      cancelable: true,
    });
    window.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
  });
});
