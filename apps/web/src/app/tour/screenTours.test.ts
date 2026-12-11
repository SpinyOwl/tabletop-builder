import { describe, expect, it } from "vitest";
import { screenTourFor } from "./screenTours";

describe("screenTourFor", () => {
  it("finds the tour of each workbench screen by its route", () => {
    expect(screenTourFor("/p/p1/c/c1")?.id).toBe("screen.editor");
    expect(screenTourFor("/p/p1/d/d1")?.id).toBe("screen.deck");
    expect(screenTourFor("/p/p1/t/t1")?.id).toBe("screen.table");
    expect(screenTourFor("/p/p1/p/pp1")?.id).toBe("screen.print");
    expect(screenTourFor("/p/p1/play/c1")?.id).toBe("screen.play");
  });

  it("has none for the library, the overview and pages without one", () => {
    expect(screenTourFor("/")).toBeUndefined();
    expect(screenTourFor("/p/p1")).toBeUndefined();
    expect(screenTourFor("/p/p1/translations")).toBeUndefined();
    expect(screenTourFor("/p/p1/resources/icons")).toBeUndefined();
  });
});
