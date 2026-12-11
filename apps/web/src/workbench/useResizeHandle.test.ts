import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { KeyboardEvent } from "react";
import { useResizeHandle, type GrowDirection } from "./useResizeHandle";

function press(grow: GrowDirection, key: string) {
  const setSize = vi.fn();
  const { result } = renderHook(() => useResizeHandle(200, setSize, grow));
  const preventDefault = vi.fn();
  act(() => result.current.onKeyDown({ key, preventDefault } as unknown as KeyboardEvent));
  return { setSize, preventDefault };
}

describe("useResizeHandle", () => {
  it("grows a panel when its handle moves the growing way", () => {
    expect(press("right", "ArrowRight").setSize).toHaveBeenCalledWith(216);
    expect(press("left", "ArrowLeft").setSize).toHaveBeenCalledWith(216);
    expect(press("up", "ArrowUp").setSize).toHaveBeenCalledWith(216);
  });

  it("shrinks it the other way", () => {
    expect(press("up", "ArrowDown").setSize).toHaveBeenCalledWith(184);
  });

  it("ignores keys of the other axis", () => {
    const { setSize, preventDefault } = press("up", "ArrowLeft");
    expect(setSize).not.toHaveBeenCalled();
    expect(preventDefault).not.toHaveBeenCalled();
  });
});
