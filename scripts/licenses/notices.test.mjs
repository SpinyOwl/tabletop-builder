import { describe, expect, it } from "vitest";
import { buildNotices, findDisallowed, formatNoticesText } from "./notices.mjs";

const pkg = (name, license, dir = name) => ({
  source: "npm",
  name,
  version: "1.0.0",
  license,
  homepage: null,
  dir,
});

describe("findDisallowed", () => {
  it("lists packages with a license outside the allowlist", () => {
    expect(findDisallowed([pkg("a", "MIT"), pkg("b", "GPL-3.0-only")]).map((p) => p.name)).toEqual([
      "b",
    ]);
  });
});

describe("buildNotices", () => {
  const texts = { a: "MIT text", b: "MIT text", c: null };
  const notices = buildNotices(
    [pkg("c", "ISC"), pkg("b", "MIT"), pkg("a", "MIT")],
    (dir) => texts[dir],
  );

  it("sorts packages by name and shares identical texts", () => {
    expect(notices.packages.map((p) => [p.name, p.text])).toEqual([
      ["a", 0],
      ["b", 0],
      ["c", null],
    ]);
    expect(notices.texts).toEqual(["MIT text"]);
  });

  it("formats a plain-text file with every package", () => {
    const text = formatNoticesText(notices);
    expect(text).toContain("a 1.0.0 (npm) — MIT\n\nMIT text");
    expect(text).toContain("c 1.0.0 (npm) — ISC\n\n(no license file shipped");
  });
});
