import { describe, expect, it } from "vitest";
import { TableSchema } from "@ttb/core";
import { bindingOfKind, columnOf, kindOf } from "./bindingKind";

const factions = TableSchema.parse({
  id: "f",
  name: "Factions",
  key: "k",
  columns: [
    { id: "k", name: "Key" },
    { id: "c", name: "Colour" },
  ],
  rows: [],
});
const sources = { fields: [{ name: "Faction", numeric: false }], lookups: [factions] };

describe("binding kinds", () => {
  it("reads a one-field template as a column", () => {
    expect(columnOf({ kind: "template", template: "{{ Name }}" })).toBe("Name");
    expect(kindOf({ kind: "template", template: "{{Name}}!" })).toBe("template");
    expect(kindOf({ kind: "when", combine: "and", conditions: [] })).toBe("expr");
    expect(kindOf(undefined)).toBe("none");
  });

  it("starts each kind from the field the binding already reads", () => {
    const column = { kind: "template" as const, template: "{{Cost}}" };
    expect(bindingOfKind("expr", column, sources)).toEqual({ kind: "expr", expr: "Cost" });
    const spaced = { kind: "template" as const, template: "{{Card type}}" };
    expect(bindingOfKind("expr", spaced, sources)).toEqual({ kind: "expr", expr: "'Card type'" });
    expect(bindingOfKind("lookup", undefined, sources)).toEqual({
      kind: "lookup",
      table: "f",
      key: "{{Faction}}",
      column: "c",
    });
    expect(bindingOfKind("template", column, sources)).toEqual(column);
    expect(bindingOfKind("none", column, sources)).toBeUndefined();
  });
});
