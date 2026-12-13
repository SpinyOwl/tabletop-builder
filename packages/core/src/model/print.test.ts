import { describe, expect, it } from "vitest";
import { materialProfile, PrintProfileSchema, printsMaterial } from "./print";

const profile = PrintProfileSchema.parse({ id: "p", name: "A4" });

describe("material print settings", () => {
  it("print every material on the profile's paper by default", () => {
    expect(profile.materials).toEqual({});
    expect(printsMaterial(profile, "board")).toBe(true);
    expect(materialProfile(profile, "board")).toEqual(profile);
  });

  it("let one material take its own paper and margins, or stay out", () => {
    const own = PrintProfileSchema.parse({
      id: "p",
      name: "A4",
      materials: {
        board: { paper: { width: 297, height: 420 }, margin: 10 },
        film: { print: false },
      },
    });
    expect(materialProfile(own, "board")).toMatchObject({
      paper: { width: 297, height: 420 },
      margin: 10,
      orientation: "portrait",
    });
    expect(materialProfile(own, "paper").paper).toEqual({ width: 210, height: 297 });
    expect(printsMaterial(own, "film")).toBe(false);
  });
});
