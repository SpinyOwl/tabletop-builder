import { describe, expect, it } from "vitest";
import { act, renderHook } from "@testing-library/react";
import type { PointerEvent } from "react";
import { dragAngle, flipsAfterDrag, useCardFlip } from "./useCardFlip";

const at = (clientX: number) =>
  ({ button: 0, clientX, pointerId: 1, currentTarget: {} }) as unknown as PointerEvent<HTMLElement>;

describe("card flip", () => {
  it("turns past the threshold only", () => {
    expect(flipsAfterDrag(59)).toBe(false);
    expect(flipsAfterDrag(-60)).toBe(true);
  });

  it("follows the drag, at most half a turn", () => {
    expect(dragAngle(false, 100)).toBe(60);
    expect(dragAngle(true, -100)).toBe(120);
    expect(dragAngle(false, 1000)).toBe(180);
  });

  it("flips on a click and on a long drag, not on a short one", () => {
    const { result } = renderHook(() => useCardFlip());
    const drag = (to: number) => {
      act(() => result.current.handlers.onPointerDown(at(100)));
      act(() => result.current.handlers.onPointerMove(at(100 + to)));
      act(() => result.current.handlers.onPointerUp());
    };
    drag(0);
    expect(result.current.flipped).toBe(true);
    drag(30);
    expect(result.current.flipped).toBe(true);
    drag(-80);
    expect(result.current.flipped).toBe(false);
    act(() => result.current.flip());
    expect(result.current.angle).toBe(180);
  });
});
