import { describe, expect, it } from "vitest";
import { createTemplate } from "../model/factory";
import type { Template } from "../model/template";
import { pathToCustomShape } from "./convert";
import { shapeIssues } from "./checks";

function template(d: string, init: Partial<Template> = {}): Template {
  const t = createTemplate("token", { width: 20, height: 20, safe: 2, ...init });
  t.shape = pathToCustomShape(d)!;
  delete t.back;
  return t;
}

describe("shape checks", () => {
  it("finds nothing wrong with a plain square, and ignores presets", () => {
    expect(shapeIssues(template("M0 0H20V20H0Z"))).toEqual([]);
    expect(shapeIssues(createTemplate("card"))).toEqual([]);
  });

  it("finds a contour crossing itself (a bow tie)", () => {
    expect(shapeIssues(template("M0 0L20 20H0L20 0Z"))).toContainEqual({
      kind: "selfCrossing",
      contour: 0,
    });
  });

  it("finds a flat contour and a safe area that vanishes", () => {
    const flat = template("M0 0H20V20H0Z M0 0L5 0L10 0Z");
    expect(shapeIssues(flat)).toContainEqual({ kind: "noArea", contour: 1 });
    const thin = template("M0 0H20V3H0Z", { height: 3 });
    expect(shapeIssues(thin)).toContainEqual({ kind: "safeAreaEmpty" });
  });

  it("finds a corner rounded past half its side", () => {
    const t = template("M0 0H20V20H0Z");
    if (t.shape.kind === "custom") t.shape.contours[0]!.points[1]!.radius = 15;
    expect(shapeIssues(t)).toContainEqual({ kind: "radiusTooLarge", contour: 0, point: 1 });
  });

  it("measures the rounding by the corner's angle: a sharp tip needs more of its sides", () => {
    const sharp = template("M0 0H20L10 20Z");
    if (sharp.shape.kind === "custom") sharp.shape.contours[0]!.points[2]!.radius = 6;
    expect(shapeIssues(sharp)).toContainEqual({ kind: "radiusTooLarge", contour: 0, point: 2 });
    const hex = template("M5 0H15L20 10L15 20H5L0 10Z");
    if (hex.shape.kind === "custom") hex.shape.contours[0]!.points[1]!.radius = 7;
    expect(shapeIssues(hex)).not.toContainEqual(
      expect.objectContaining({ kind: "radiusTooLarge" }),
    );
  });

  it("warns that a lopsided outline with a back won't line up after turning the sheet", () => {
    const lopsided = template("M0 0H20L0 20Z", { sharedBack: "b" });
    expect(shapeIssues(lopsided)).toContainEqual({ kind: "asymmetricBack" });
    expect(shapeIssues(template("M10 0L20 20H0Z", { sharedBack: "b" }))).toEqual([]);
  });
});
