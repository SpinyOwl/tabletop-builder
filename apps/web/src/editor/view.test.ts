import { afterEach, describe, expect, it, vi } from "vitest";
import { createComponent } from "@ttb/core";
import { ensureSide } from "./commands";
import { fitView, viewportSize, zoomAtCentre } from "./view";

afterEach(() => document.body.replaceChildren());

function mountViewport(w: number, h: number) {
  const el = document.createElement("div");
  el.className = "canvas-wrap";
  el.getBoundingClientRect = () => ({ width: w, height: h }) as DOMRect;
  document.body.append(el);
}

describe("view", () => {
  it("fits the component with bleed and centres it", () => {
    const c = createComponent("card", { width: 60, height: 90, bleed: 3 });
    const setView = vi.fn();
    fitView(c, "face", { w: 756, h: 1056 }, setView);
    const [zoom, pan] = setView.mock.lastCall!;
    expect(zoom).toBeCloseTo(10);
    expect(pan.x).toBeCloseTo(-7.8);
    expect(pan.y).toBeCloseTo(-7.8);
  });

  it("fits the face and the back side by side", () => {
    const c = createComponent("card", { width: 60, height: 90, bleed: 3 });
    ensureSide(c, "back");
    const setView = vi.fn();
    fitView(c, "both", { w: 1536, h: 1056 }, setView);
    const [zoom, pan] = setView.mock.lastCall!;
    expect(zoom).toBeCloseTo(10);
    expect(pan.x).toBeCloseTo(-7.8);
  });

  it("reads the viewport size only when mounted", () => {
    expect(viewportSize()).toBeUndefined();
    mountViewport(400, 300);
    expect(viewportSize()).toEqual({ w: 400, h: 300 });
  });

  it("zooms around the viewport centre", () => {
    mountViewport(400, 200);
    const setView = vi.fn();
    zoomAtCentre(2, { zoom: 2, pan: { x: 0, y: 0 } }, setView);
    expect(setView).toHaveBeenCalledWith(4, { x: 50, y: 25 });
  });
});
