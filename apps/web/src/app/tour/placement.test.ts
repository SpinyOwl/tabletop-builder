import { describe, expect, it } from "vitest";
import { placePopover } from "./placement";

const popover = { width: 300, height: 150 };
const viewport = { width: 1440, height: 900 };

describe("placePopover", () => {
  it("puts the popover on the wanted side of the target", () => {
    const target = { left: 40, top: 100, width: 260, height: 600 };
    expect(placePopover(target, "right", popover, viewport)).toEqual({
      kind: "floating",
      left: 314,
      top: 325,
    });
  });

  it("flips to the opposite side when the wanted one has no room", () => {
    const target = { left: 500, top: 20, width: 200, height: 40 };
    const placement = placePopover(target, "top", popover, viewport);
    expect(placement).toMatchObject({ kind: "floating", top: 74 });
  });

  it("keeps the popover inside the window", () => {
    const target = { left: 1300, top: 850, width: 140, height: 50 };
    const placement = placePopover(target, "right", popover, viewport);
    expect(placement).toEqual({ kind: "floating", left: 1128, top: 738 });
  });

  it("centres the popover when the step has no target", () => {
    expect(placePopover(null, "bottom", popover, viewport)).toEqual({
      kind: "floating",
      left: 570,
      top: 375,
    });
  });

  it("docks at the bottom in a narrow window", () => {
    const target = { left: 0, top: 0, width: 100, height: 100 };
    expect(placePopover(target, "right", popover, { width: 800, height: 900 })).toEqual({
      kind: "docked",
    });
  });
});
