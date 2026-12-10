import { useState } from "react";
import type { Row } from "@ttb/core";

export interface RowPick {
  /** Shift: range from the last pick; Ctrl/Cmd: add or remove one row. */
  range: boolean;
  toggle: boolean;
}

/** Rows picked by their numbers, kept by id so edits and sorting don't move the pick. */
export function useRowSelection(rows: readonly Row[]) {
  const [ids, setIds] = useState<string[]>([]);
  const [anchor, setAnchor] = useState<number | null>(null);
  const live = ids.filter((id) => rows.some((r) => r.id === id));

  const pick = (index: number, { range, toggle }: RowPick) => {
    const id = rows[index]?.id;
    if (!id) return;
    if (range && anchor !== null) {
      const [from, to] = anchor < index ? [anchor, index] : [index, anchor];
      setIds(rows.slice(from, to + 1).map((r) => r.id));
      return;
    }
    setAnchor(index);
    if (toggle) setIds(live.includes(id) ? live.filter((x) => x !== id) : [...live, id]);
    else setIds([id]);
  };

  return { selected: live, pick, clear: () => setIds([]) };
}
