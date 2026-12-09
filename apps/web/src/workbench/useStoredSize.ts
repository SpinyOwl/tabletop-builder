import { useState } from "react";
import { readSetting, writeSetting } from "../app/settings";

export interface SizeLimits {
  initial: number;
  min: number;
  max: number;
}

const clamp = (v: number, { min, max }: SizeLimits) => Math.min(max, Math.max(min, v));

/** A panel size in px, kept within limits and remembered between visits. */
export function useStoredSize(key: string, limits: SizeLimits): [number, (px: number) => void] {
  const [size, setSize] = useState(() => {
    const stored = Number(readSetting(`layout.${key}`));
    return clamp(Number.isFinite(stored) && stored > 0 ? stored : limits.initial, limits);
  });
  const update = (px: number) => {
    const next = clamp(Math.round(px), limits);
    setSize(next);
    writeSetting(`layout.${key}`, String(next));
  };
  return [size, update];
}
