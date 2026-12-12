import { describe, expect, it } from "vitest";
import { faceFromFileName, faceFromStyleName } from "./fontFace";

describe("font face from names", () => {
  it("reads weight and style from a style name", () => {
    expect(faceFromStyleName("SemiBold")).toEqual({ weight: 600, style: "normal" });
    expect(faceFromStyleName("ExtraBold Italic")).toEqual({ weight: 800, style: "italic" });
    expect(faceFromStyleName("")).toEqual({ weight: 400, style: "normal" });
  });

  it("guesses the face from a file name", () => {
    expect(faceFromFileName("fonts/Roboto-ExtraBoldItalic.woff2")).toEqual({
      family: "Roboto",
      weight: 800,
      style: "italic",
    });
    expect(faceFromFileName("Caveat.otf")).toEqual({
      family: "Caveat",
      weight: 400,
      style: "normal",
    });
  });
});
