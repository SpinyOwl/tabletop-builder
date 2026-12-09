import type { Component } from "@ttb/core";

/** Zooms so the whole component with bleed fits the viewport, centred. */
export function fitView(
  c: Component,
  size: { w: number; h: number },
  setView: (z: number, p: { x: number; y: number }) => void,
) {
  const pad = 48;
  const w = c.width + 2 * c.bleed;
  const h = c.height + 2 * c.bleed;
  const z = Math.max(0.5, Math.min((size.w - pad * 2) / w, (size.h - pad * 2) / h));
  setView(z, { x: c.width / 2 - size.w / z / 2, y: c.height / 2 - size.h / z / 2 });
}
