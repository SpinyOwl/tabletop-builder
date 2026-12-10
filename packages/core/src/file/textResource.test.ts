import { describe, expect, it } from "vitest";
import { decodeTextResource, encodeTextResource } from "./textResource";

describe("text resource files", () => {
  it("round-trips id and folder in a first-line comment", () => {
    const html = encodeTextResource("html", { id: "m1", folder: "f1" }, "<p>x</p>");
    expect(html).toBe('<!-- ttb {"id":"m1","folder":"f1"} -->\n<p>x</p>');
    expect(decodeTextResource("html", html)).toEqual({
      meta: { id: "m1", folder: "f1" },
      text: "<p>x</p>",
    });
    const css = encodeTextResource("css", { id: "s1" }, "a{}");
    expect(decodeTextResource("css", css)).toEqual({ meta: { id: "s1" }, text: "a{}" });
  });

  it("keeps a file without a valid header as text", () => {
    expect(decodeTextResource("html", "<p>x</p>")).toEqual({ text: "<p>x</p>" });
    expect(decodeTextResource("html", "<!-- ttb {bad} -->\n<p/>")).toEqual({
      text: "<!-- ttb {bad} -->\n<p/>",
    });
    expect(decodeTextResource("css", '/* ttb {"x":1} */\na{}').meta).toBeUndefined();
  });

  it("reads a header-only file as empty text", () => {
    expect(decodeTextResource("css", '/* ttb {"id":"s1"} */')).toEqual({
      meta: { id: "s1" },
      text: "",
    });
  });
});
