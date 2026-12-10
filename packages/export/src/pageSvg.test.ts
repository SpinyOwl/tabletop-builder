import { describe, expect, it } from "vitest";
import { createComponent, createGroup, createNode, createProject } from "@ttb/core";
import { createContext, toSvgString } from "@ttb/render-svg";
import { flatPageSvg, pageSvg } from "./pageSvg";
import type { ExportCard } from "./plan";
import type { Sheet } from "./imposition";

const rect = (fill: string) => createNode({ type: "rect", w: 10, h: 10, style: { fill } });
const face = createComponent("card", { face: createGroup([rect("#f00")]) });
const back = createComponent("card", { face: createGroup([rect("#00f")]) });
const scope = {
  project: createProject("p"),
  index: 1,
  copy: 1,
  total: 1,
  date: "",
  req: { locale: "en", fallback: "en" },
};
const card: ExportCard = {
  component: face,
  scope,
  back: { component: back, side: "face" },
  name: "1",
};
const sheet: Sheet = {
  paper: { width: 100, height: 100 },
  trim: { width: 63, height: 88 },
  bleed: 0,
  columns: 1,
  rows: 1,
  placements: [{ item: 0, column: 0, row: 0, x: 18.5, y: 6 }],
};
const base = createContext({ target: "print" });

describe("pageSvg", () => {
  it("draws card faces on the front and backs on the back", () => {
    const front = toSvgString(
      pageSvg({ sheet, side: "front" }, [card], base, { cropMarks: false, pageIndex: 0 }),
    );
    const rear = toSvgString(
      pageSvg({ sheet, side: "back" }, [card], base, { cropMarks: false, pageIndex: 1 }),
    );
    expect(front).toContain("#f00");
    expect(rear).toContain("#00f");
    expect(rear).toContain('id="p1_cell0"');
  });

  it("leaves the cell blank when a card has no back", () => {
    const svg = toSvgString(
      pageSvg({ sheet, side: "back" }, [{ ...card, back: undefined }], base, {
        cropMarks: false,
        pageIndex: 0,
      }),
    );
    expect(svg).not.toContain("translate(");
  });
});

describe("flatPageSvg", () => {
  it("draws the page through the flat card art", async () => {
    const shadowed = createComponent("card", {
      face: createGroup([
        createNode({
          type: "rect",
          w: 10,
          h: 10,
          effects: [{ type: "shadow", dx: 1, dy: 1, blur: 1, color: "#000" }],
        }),
      ]),
    });
    const svg = toSvgString(
      await flatPageSvg({ sheet, side: "front" }, [{ ...card, component: shadowed }], base, {
        cropMarks: false,
        pageIndex: 0,
        rasterize: async () => "data:baked",
      }),
    );
    expect(svg).toContain('href="data:baked"');
    expect(svg).not.toContain("<filter");
  });
});
