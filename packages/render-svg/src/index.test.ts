import { describe, expect, it } from "vitest";
import { escapeXml, svgDocument } from "./index";

describe("svgDocument", () => {
  it("uses millimetres as user units", () => {
    const svg = svgDocument(63, 88, "");
    expect(svg).toContain('width="63mm"');
    expect(svg).toContain('viewBox="0 0 63 88"');
  });

  it("escapes text", () => {
    expect(escapeXml(`<a href="x">&'`)).toBe("&lt;a href=&quot;x&quot;&gt;&amp;&#39;");
  });
});
