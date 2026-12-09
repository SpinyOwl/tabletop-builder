import { describe, expect, it } from "vitest";
import { matchAxis, snapMove, snapResize, snapTargets } from "./snapGuides";

const sheet = { width: 60, height: 90, safe: 3 };

describe("snap guides", () => {
  it("collects trim, centre, safe and layer targets", () => {
    const t = snapTargets(sheet, [{ x: 10, y: 20, w: 10, h: 4 }]);
    expect(t.x.map((x) => x.at)).toEqual([0, 60, 30, 3, 57, 10, 15, 20]);
    expect(t.y.find((y) => y.at === 45)?.kind).toBe("centre");
    expect(snapTargets({ ...sheet, safe: 0 }, []).x).toHaveLength(3);
  });

  it("picks the closest target within tolerance", () => {
    const targets = snapTargets(sheet, []).x;
    expect(matchAxis([29.4], targets, 1)).toEqual({
      delta: expect.closeTo(0.6),
      target: { at: 30, kind: "centre" },
    });
    expect(matchAxis([20], targets, 1)).toBeUndefined();
  });

  it("centres a moved box and reports a guide per snapped axis", () => {
    const r = snapMove({ x: 24.5, y: 50, w: 10, h: 10 }, snapTargets(sheet, []), 1);
    expect(r.box.x).toBeCloseTo(25);
    expect(r.box.y).toBe(50);
    expect(r.guides).toEqual([{ axis: "x", at: 30, kind: "centre" }]);
  });

  it("snaps only the edges a resize handle drags", () => {
    const r = snapResize({ x: 10, y: 10, w: 46.6, h: 20 }, "e", snapTargets(sheet, []), 1);
    expect(r.box).toEqual({ x: 10, y: 10, w: expect.closeTo(47), h: 20 });
    expect(r.guides).toEqual([{ axis: "x", at: 57, kind: "safe" }]);
    const w = snapResize({ x: 2.6, y: 10, w: 20, h: 20 }, "nw", snapTargets(sheet, []), 1);
    expect(w.box.x).toBeCloseTo(3);
    expect(w.box.w).toBeCloseTo(19.6);
  });
});
