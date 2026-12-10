import { describe, expect, it } from "vitest";
import { createProject } from "../model/factory";
import type { CardScope } from "./cardFields";
import { evaluateBinding, fillTemplate } from "./bindings";

function scope(): CardScope {
  const project = createProject("Spells", "deck");
  const table = project.tables[0]!;
  const key = { id: "k", name: "Key", type: "text" as const, translatable: false };
  const phrase = { id: "p", name: "Phrase", type: "text" as const, translatable: true };
  project.tables.push({
    id: "t_tr",
    name: "Translations",
    key: "k",
    columns: [key, phrase],
    rows: [{ id: "r", cells: { k: "ui.cost", p: { en: "Cost" } } }],
    source: { kind: "local" },
    trash: [],
  });
  project.translationTable = "t_tr";
  return {
    project,
    table,
    row: table.rows[0],
    index: 2,
    copy: 1,
    total: 3,
    date: "2026-12-09",
    req: { locale: "en", fallback: "en" },
  };
}

describe("fillTemplate", () => {
  it("fills fields and translations, keeps unknown placeholders", () => {
    expect(fillTemplate("{{t:ui.cost}}: {{Cost}} ({{ nope }})", scope())).toBe(
      "Cost: 3 ({{ nope }})",
    );
  });
});

describe("evaluateBinding", () => {
  it("evaluates every binding kind", () => {
    const s = scope();
    expect(evaluateBinding({ kind: "template", template: "#{{$index}}" }, s)).toBe("#2");
    expect(evaluateBinding({ kind: "expr", expr: "Cost * 2" }, s)).toBe(6);
    expect(evaluateBinding({ kind: "expr", expr: "Cost >" }, s)).toBeUndefined();
    expect(
      evaluateBinding(
        {
          kind: "when",
          combine: "and",
          conditions: [{ field: "Name", op: "eq", value: "Fireball" }],
        },
        s,
      ),
    ).toBe(true);
    expect(
      evaluateBinding(
        { kind: "lookup", table: "Translations", key: "ui.{{Name}}", column: "Phrase" },
        s,
      ),
    ).toBeUndefined();
    expect(
      evaluateBinding(
        { kind: "lookup", table: "Translations", key: "ui.cost", column: "Phrase" },
        s,
      ),
    ).toBe("Cost");
  });
});
