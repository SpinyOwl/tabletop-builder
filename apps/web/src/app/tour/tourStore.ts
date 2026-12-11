import { create } from "zustand";
import type { Tour, TourContext } from "./types";
import { writeTourProgress } from "./tourProgress";

interface ActiveTour {
  tour: Tour;
  index: number;
  /** The way the last move went: a step whose element is missing is passed over that way. */
  direction: 1 | -1;
  context: TourContext;
}

interface TourState {
  active: ActiveTour | null;
  /** The tour that just ran to its end, until `dismissFinished`; for follow-ups such as keeping the demo. */
  finished: { tourId: string; context: TourContext } | null;
  dismissFinished(): void;
  start(tour: Tour, options?: { from?: number; context?: TourContext }): void;
  next(): void;
  back(): void;
  /** Passes over the current step in the direction of the last move. */
  pass(): void;
  /** Closes the tour and remembers the step, so it can resume there. */
  stop(): void;
  /** Closes the tour for good: the welcome is not offered again. */
  skip(): void;
}

function clampStep(tour: Tour, index: number) {
  return Math.min(Math.max(index, 0), tour.steps.length - 1);
}

export const useTour = create<TourState>()((set, get) => ({
  active: null,
  finished: null,
  dismissFinished: () => set({ finished: null }),
  start: (tour, { from = 0, context = {} } = {}) =>
    set({ active: { tour, index: clampStep(tour, from), direction: 1, context } }),
  next: () => {
    const active = get().active;
    if (!active) return;
    if (active.index + 1 < active.tour.steps.length) {
      set({ active: { ...active, index: active.index + 1, direction: 1 } });
      return;
    }
    writeTourProgress(active.tour.id, { state: "done" });
    set({ active: null, finished: { tourId: active.tour.id, context: active.context } });
  },
  back: () => {
    const active = get().active;
    if (active && active.index > 0)
      set({ active: { ...active, index: active.index - 1, direction: -1 } });
  },
  pass: () => {
    const active = get().active;
    if (active?.direction === -1 && active.index > 0) get().back();
    else get().next();
  },
  stop: () => {
    const active = get().active;
    if (!active) return;
    writeTourProgress(active.tour.id, { state: "stopped", step: active.index });
    set({ active: null });
  },
  skip: () => {
    const active = get().active;
    if (!active) return;
    writeTourProgress(active.tour.id, { state: "skipped" });
    set({ active: null });
  },
}));
