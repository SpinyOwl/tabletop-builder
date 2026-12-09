import { useState } from "react";
import { readSetting, writeSetting } from "../app/settings";

function parse(raw: string | null): string[] | null {
  try {
    const value: unknown = raw === null ? null : JSON.parse(raw);
    return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : null;
  } catch {
    return null;
  }
}

/** A set of keys (such as expanded tree rows) remembered between visits. */
export function useStoredSet(
  key: string,
  initial: readonly string[],
): [ReadonlySet<string>, (item: string, present: boolean) => void, () => void] {
  const [items, setItems] = useState<ReadonlySet<string>>(
    () => new Set(parse(readSetting(key)) ?? initial),
  );
  const save = (next: ReadonlySet<string>) => {
    setItems(next);
    writeSetting(key, JSON.stringify([...next]));
  };
  const toggle = (item: string, present: boolean) => {
    const next = new Set(items);
    if (present) next.add(item);
    else next.delete(item);
    save(next);
  };
  return [items, toggle, () => save(new Set())];
}
