import { useCallback, type KeyboardEvent } from "react";
import { useSearchParams } from "react-router";
import { gridStepOf, stepInGrid } from "./gridNav";

const TILE = '[role="option"]';

/**
 * The selected card of the deck tab, kept in the URL as `?card=N` (so the
 * problems panel can point at a card), and arrow-key moves between tiles.
 */
export function useDeckSelection() {
  const [params, setParams] = useSearchParams();
  const selected = Number(params.get("card")) || undefined;
  const select = useCallback(
    (index: number | undefined) =>
      setParams(
        (p) => {
          if (index === undefined) p.delete("card");
          else p.set("card", String(index));
          return p;
        },
        { replace: true },
      ),
    [setParams],
  );
  const onKeyDown = useCallback(
    (e: KeyboardEvent<HTMLElement>) => {
      const step = gridStepOf(e.key);
      if (!step) return;
      const tiles = [...e.currentTarget.querySelectorAll<HTMLElement>(TILE)];
      const at = Math.max(0, tiles.indexOf(document.activeElement as HTMLElement));
      const spots = tiles.map((tile) => {
        const r = tile.getBoundingClientRect();
        return { top: Math.round(r.top), center: r.left + r.width / 2 };
      });
      const next = tiles[stepInGrid(spots, at, step)];
      if (!next) return;
      e.preventDefault();
      next.focus();
      select(Number(next.dataset.index));
    },
    [select],
  );
  return { selected, select, onKeyDown };
}
