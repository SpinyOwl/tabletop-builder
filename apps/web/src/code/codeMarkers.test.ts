import { describe, expect, it } from "vitest";
import type { FieldEntry } from "@ttb/core";
import { issueRange, openingTag, unknownFields } from "./codeMarkers";

const html = '<div class="card">\n  <img src="x.png" onerror="go()">\n  <b>{{Name}}</b>\n</div>';
const img = html.indexOf("<img");

const entry = (kind: FieldEntry["kind"], name: string): FieldEntry => ({ kind, name, detail: "" });
const catalog = [
  entry("column", "Name"),
  entry("variable", "Edition"),
  entry("system", "$index"),
  entry("keyword", "Haste"),
];

describe("code markers", () => {
  it("reaches from a tag's start to its closing >", () => {
    expect(openingTag(html, img)).toEqual({ start: img, end: html.indexOf(">", img) + 1 });
    expect(openingTag("<b", 0)).toEqual({ start: 0, end: 0 });
  });

  it("underlines an issue's tag, or the attribute it removed", () => {
    const tag = issueRange(html, { kind: "missingAsset", detail: "x.png", at: img });
    expect(html.slice(tag!.start, tag!.end)).toBe('<img src="x.png" onerror="go()">');
    const attr = issueRange(html, { kind: "droppedAttribute", detail: "img onerror", at: img });
    expect(html.slice(attr!.start, attr!.end)).toBe("onerror");
    expect(issueRange(html, { kind: "overflow", detail: "" })).toBeUndefined();
  });

  it("finds {{…}} that name nothing in the project", () => {
    const source =
      "{{Name}} {{ row.Name }} {{project.Edition}} {{$index}} {{$i}} {{t:any}} " +
      "{{keyword:Haste}} {{Nope}} {{row.Edition}} {{keyword:Slow}} {{$when}}";
    const found = unknownFields(source, catalog);
    expect(found.map((f) => f.name)).toEqual([
      "t:any",
      "Nope",
      "row.Edition",
      "keyword:Slow",
      "$when",
    ]);
    expect(source.slice(found[1]!.start, found[1]!.end)).toBe("{{Nope}}");
  });
});
