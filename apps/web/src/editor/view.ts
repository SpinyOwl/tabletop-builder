import type { Component } from "@ttb/core";
import { framesSpan, sideFrames } from "./canvas/sides";
import { MAX_ZOOM, MIN_ZOOM, type SideView } from "./editorStore";

/** Zooms so every shown side of the component with bleed fits the viewport, centred. */
export function fitView(
  c: Component,
  sideView: SideView,
  size: { w: number; h: number },
  setView: (z: number, p: { x: number; y: number }) => void,
) {
  const pad = 48;
  const span = framesSpan(c, sideFrames(c, sideView));
  const w = span + 2 * c.bleed;
  const h = c.height + 2 * c.bleed;
  const z = Math.max(MIN_ZOOM, Math.min((size.w - pad * 2) / w, (size.h - pad * 2) / h));
  setView(z, { x: span / 2 - size.w / z / 2, y: c.height / 2 - size.h / z / 2 });
}

/** Pixel size of the editor viewport, if it is mounted. */
export function viewportSize(): { w: number; h: number } | undefined {
  const r = document.querySelector(".canvas-wrap")?.getBoundingClientRect();
  return r ? { w: r.width, h: r.height } : undefined;
}

/** Zooms by a factor keeping the viewport centre in place. */
export function zoomAtCentre(
  factor: number,
  view: { zoom: number; pan: { x: number; y: number } },
  setView: (z: number, p: { x: number; y: number }) => void,
) {
  const size = viewportSize();
  if (!size) return;
  const { zoom, pan } = view;
  const cx = pan.x + size.w / zoom / 2;
  const cy = pan.y + size.h / zoom / 2;
  const next = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom * factor));
  setView(next, { x: cx - size.w / next / 2, y: cy - size.h / next / 2 });
}
