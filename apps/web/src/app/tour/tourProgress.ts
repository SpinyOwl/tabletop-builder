import { readSetting, writeSetting } from "../settings";

/** How far a person got through one tour. */
export type TourProgress =
  { state: "done" } | { state: "skipped" } | { state: "stopped"; step: number };

type ProgressByTour = Record<string, TourProgress>;

const KEY = "tour";

function readAll(): ProgressByTour {
  try {
    const parsed: unknown = JSON.parse(readSetting(KEY) ?? "{}");
    return parsed && typeof parsed === "object" ? (parsed as ProgressByTour) : {};
  } catch {
    return {};
  }
}

export function readTourProgress(tourId: string): TourProgress | undefined {
  return readAll()[tourId];
}

export function writeTourProgress(tourId: string, progress: TourProgress): void {
  writeSetting(KEY, JSON.stringify({ ...readAll(), [tourId]: progress }));
}
