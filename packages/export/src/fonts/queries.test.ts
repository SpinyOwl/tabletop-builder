import { describe, expect, it } from "vitest";
import {
  createComponent,
  createGroup,
  createNode,
  parseRichText,
  TextStyleSchema,
} from "@ttb/core";
import { fontQueries } from "./queries";

const text = (font: string, weight: number) =>
  createNode({
    type: "text",
    content: parseRichText("x"),
    box: { w: 10, h: 5, fit: "none" },
    textStyle: TextStyleSchema.parse({ font, weight }),
  });

describe("fontQueries", () => {
  it("lists each family and weight with bold and italic, once", () => {
    const a = createComponent("card", { face: createGroup([text("Noto Sans", 400)]) });
    const b = createComponent("card", {
      face: createGroup([text("Noto Sans", 400)]),
      back: createGroup([text("Noto Serif", 800)]),
    });
    expect(fontQueries([a, b])).toEqual([
      { family: "Noto Sans", weight: 400, italic: false },
      { family: "Noto Sans", weight: 700, italic: false },
      { family: "Noto Sans", weight: 400, italic: true },
      { family: "Noto Sans", weight: 700, italic: true },
      { family: "Noto Serif", weight: 800, italic: false },
      { family: "Noto Serif", weight: 800, italic: true },
    ]);
  });
});
