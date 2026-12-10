import { describe, expect, it } from "vitest";
import { findSlot } from "./completions";

describe("findSlot", () => {
  it("offers fields inside {{", () => {
    expect(findSlot("html", "<b>{{Na")).toEqual({
      typed: "Na",
      kinds: ["column", "variable", "system"],
      close: "}}",
    });
  });

  it("offers keywords after keyword:", () => {
    expect(findSlot("html", "{{keyword:Ha")).toMatchObject({ typed: "Ha", kinds: ["keyword"] });
  });

  it("offers icons after a colon in text, not in attributes", () => {
    expect(findSlot("html", "<i>Cost :fi")).toMatchObject({ typed: "fi", kinds: ["icon"] });
    expect(findSlot("html", '<p style="color:re')).toBeUndefined();
  });

  it("offers css vars inside var(", () => {
    expect(findSlot("css", "padding: var(--bl")).toMatchObject({
      typed: "--bl",
      kinds: ["cssVar"],
    });
    expect(findSlot("css", "color: red")).toBeUndefined();
  });

  it("stops after the field is closed", () => {
    expect(findSlot("html", "{{Name}} x")).toBeUndefined();
  });
});
