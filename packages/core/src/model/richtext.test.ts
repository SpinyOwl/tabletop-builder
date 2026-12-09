import { describe, expect, it } from "vitest";
import { parseRichText, richTextToMarkup } from "./richtext";

describe("parseRichText", () => {
  it("parses icons, keywords, fields and styles", () => {
    expect(parseRichText("Gain 2 :fire:. {{keyword:Haste}} and **{{Damage}} dmg**")).toEqual([
      { t: "text", text: "Gain 2 " },
      { t: "icon", code: "fire" },
      { t: "text", text: ". " },
      { t: "keyword", name: "Haste" },
      { t: "text", text: " and " },
      { t: "field", name: "Damage" },
      { t: "text", text: " dmg", style: { bold: true } },
    ]);
  });

  it("keeps line breaks and system variables", () => {
    expect(parseRichText("{{$index}}/{{$total}}\n*end*")).toEqual([
      { t: "field", name: "$index" },
      { t: "text", text: "/" },
      { t: "field", name: "$total" },
      { t: "break" },
      { t: "text", text: "end", style: { italic: true } },
    ]);
  });

  it("does not treat a lone colon as an icon", () => {
    expect(parseRichText("Cost: 3")).toEqual([{ t: "text", text: "Cost: 3" }]);
  });

  it("round-trips through markup", () => {
    const src = "Deal **4** dmg :fire: {{keyword:Haste}} {{row.Name}}";
    expect(richTextToMarkup(parseRichText(src))).toBe(src);
  });
});
