import { describe, expect, it } from "vitest";
import { createDemoProject, createProject } from "@ttb/core";
import { MAIN_TOUR, mainTourContext } from "./mainTour";

const routes = (context: Record<string, string>) =>
  MAIN_TOUR.steps.map((step) => step.route?.(context));

describe("main tour", () => {
  it("finds every page it opens in the demo project", () => {
    const demo = createDemoProject("Демо", "ru");
    const context = mainTourContext(demo);
    expect(Object.keys(context).sort()).toEqual(
      ["deck", "hero", "profile", "project", "table", "template"].sort(),
    );
    const hero = demo.components.find((c) => c.id === context.hero)!;
    expect(hero.joints.length).toBeGreaterThan(0);
    expect(routes(context).filter(Boolean)).toEqual([
      `/p/${demo.id}`,
      `/p/${demo.id}/c/${demo.decks[0]!.template}`,
      `/p/${demo.id}/t/${demo.decks[0]!.table}`,
      `/p/${demo.id}/d/${demo.decks[0]!.id}`,
      `/p/${demo.id}/c/${context.hero}`,
      `/p/${demo.id}/p/${demo.printProfiles[0]!.id}`,
    ]);
  });

  it("has no way to pages a blank project lacks, so those steps are passed over", () => {
    const blank = createProject("Пусто", "blank", "ru");
    const context = mainTourContext(blank);
    expect(Object.keys(context).sort()).toEqual(["profile", "project"]);
    expect(routes(context).filter(Boolean)).toEqual([
      `/p/${blank.id}`,
      `/p/${blank.id}/p/${context.profile}`,
    ]);
  });

  it("gives each step its own id and moves on from Play only once Play opens", () => {
    const ids = MAIN_TOUR.steps.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    const play = MAIN_TOUR.steps.find((s) => s.id === "play")!;
    expect(play.advanceOnRoute?.test("/p/p1/play/c1")).toBe(true);
    expect(play.advanceOnRoute?.test("/p/p1/c/c1")).toBe(false);
  });
});
