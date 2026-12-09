import { describe, expect, it } from "vitest";
import type { Column } from "@ttb/core";
import { cellView } from "./cellText";

const req = { locale: "ru", fallback: "en" };
const column = (over: Partial<Column> = {}): Column => ({
  id: "c",
  name: "C",
  type: "text",
  translatable: false,
  ...over,
});

describe("cellView", () => {
  it("shows plain values as text", () => {
    expect(cellView(3, column({ type: "number" }), req)).toEqual({ text: "3", missing: false });
    expect(cellView(true, column({ type: "bool" }), req)).toEqual({ text: "✓", missing: false });
    expect(cellView(false, column({ type: "bool" }), req).text).toBe("");
    expect(cellView(undefined, column(), req)).toEqual({ text: "", missing: false });
  });

  it("shows the requested language and flags a missing one", () => {
    const tr = column({ translatable: true });
    expect(cellView({ ru: "Огонь", en: "Fire" }, tr, req)).toEqual({
      text: "Огонь",
      missing: false,
    });
    expect(cellView({ en: "Fire" }, tr, req)).toEqual({ text: "Fire", missing: true });
    expect(cellView({}, tr, req)).toEqual({ text: "", missing: true });
  });
});
