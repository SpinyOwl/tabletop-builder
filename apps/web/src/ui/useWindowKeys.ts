import { useEffect } from "react";

/** Runs the action named by a pressed key (`KeyboardEvent.key`) while mounted. */
export function useWindowKeys(actions: Record<string, () => void>) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const run = actions[e.key];
      if (!run) return;
      e.preventDefault();
      run();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [actions]);
}
