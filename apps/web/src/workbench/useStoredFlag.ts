import { useCallback, useState } from "react";
import { readSetting, writeSetting } from "../app/settings";

/** An open/closed view remembered between visits. */
export function useStoredFlag(key: string, initial: boolean) {
  const [open, setOpen] = useState(() => {
    const stored = readSetting(key);
    return stored === null ? initial : stored === "open";
  });
  const set = useCallback(
    (value: boolean) => {
      setOpen(value);
      writeSetting(key, value ? "open" : "closed");
    },
    [key],
  );
  return [open, set] as const;
}
