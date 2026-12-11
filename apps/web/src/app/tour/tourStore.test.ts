import { afterEach, describe, expect, it } from "vitest";
import { useTour } from "./tourStore";
import { readTourProgress } from "./tourProgress";
import type { Tour } from "./types";

const tour: Tour = {
  id: "test",
  steps: ["a", "b", "c"].map((id) => ({ id, title: "app.title", text: "app.tagline" })),
};

const index = () => useTour.getState().active?.index;

afterEach(() => {
  useTour.setState({ active: null });
  localStorage.clear();
});

describe("tour store", () => {
  it("walks the steps and remembers a finished tour", () => {
    const { start, next, back } = useTour.getState();
    start(tour);
    next();
    next();
    back();
    expect(index()).toBe(1);
    next();
    next();
    expect(useTour.getState().active).toBeNull();
    expect(readTourProgress("test")).toEqual({ state: "done" });
  });

  it("remembers the step a stopped tour can resume from", () => {
    const { start, next, stop } = useTour.getState();
    start(tour);
    next();
    stop();
    expect(readTourProgress("test")).toEqual({ state: "stopped", step: 1 });
    start(tour, { from: 1 });
    expect(index()).toBe(1);
  });

  it("remembers a skipped tour", () => {
    useTour.getState().start(tour);
    useTour.getState().skip();
    expect(readTourProgress("test")).toEqual({ state: "skipped" });
  });

  it("passes over a step in the direction of the last move", () => {
    const { start, next, back, pass } = useTour.getState();
    start(tour, { from: 2 });
    back();
    pass();
    expect(index()).toBe(0);
    next();
    pass();
    expect(index()).toBe(2);
  });

  it("starts inside the tour even from a step that no longer exists", () => {
    useTour.getState().start(tour, { from: 9 });
    expect(index()).toBe(2);
  });

  it("reads no progress from a broken setting", () => {
    localStorage.setItem("ttb:tour", "{oops");
    expect(readTourProgress("test")).toBeUndefined();
  });
});
