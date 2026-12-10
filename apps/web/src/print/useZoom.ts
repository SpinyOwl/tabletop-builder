import { useCallback, useState } from "react";

const MIN = 1;
const MAX = 8;
const STEP = 1.25;

const clamp = (z: number) => Math.min(MAX, Math.max(MIN, z));

/** Zoom of the page viewer: 1 fits the page in the window, up to 8×. */
export function useZoom() {
  const [zoom, setZoom] = useState(MIN);
  const zoomIn = useCallback(() => setZoom((z) => clamp(z * STEP)), []);
  const zoomOut = useCallback(() => setZoom((z) => clamp(z / STEP)), []);
  const fit = useCallback(() => setZoom(MIN), []);
  return { zoom, zoomIn, zoomOut, fit, canZoomIn: zoom < MAX, canZoomOut: zoom > MIN };
}
