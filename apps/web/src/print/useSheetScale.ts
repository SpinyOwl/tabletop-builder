import { useState } from "react";
import { readSetting, writeSetting } from "../app/settings";

/** Sheet preview size as a share of "fits the view height", in percent. */
export const SHEET_SCALE = { min: 25, max: 100, step: 5 } as const;

const KEY = "print.sheetScale";

function storedScale(): number {
  const stored = Number(readSetting(KEY));
  return stored >= SHEET_SCALE.min && stored <= SHEET_SCALE.max ? stored : SHEET_SCALE.max;
}

/** The print tab's sheet size: whole sheets fit the view by default; remembered in this browser. */
export function useSheetScale() {
  const [scale, setScale] = useState(storedScale);
  const change = (next: number) => {
    setScale(next);
    writeSetting(KEY, String(next));
  };
  return [scale, change] as const;
}
