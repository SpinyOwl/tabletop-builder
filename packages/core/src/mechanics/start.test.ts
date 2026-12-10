import { describe, expect, it } from "vitest";
import type { CardScope } from "../data/cardFields";
import { createProject } from "../model/factory";
import { JointSchema, type Fastener } from "../model/component";
import { fastenerHole } from "./fastener";
import { startValue, startValues } from "./start";

function scope(health: string | number): CardScope {
  const project = createProject("Heroes", "deck");
  const table = project.tables[0]!;
  table.columns.push({ id: "c_hp", name: "Health", type: "number", translatable: false });
  const row = { id: "r", cells: { c_hp: health } };
  table.rows = [row];
  const req = { locale: "en", fallback: "en" };
  return { project, table, row, index: 1, copy: 1, total: 1, date: "2026-12-10", req };
}

const dial = (start?: unknown) =>
  JointSchema.parse({
    type: "rotate",
    id: "j",
    part: "p",
    pivot: { x: 0, y: 0 },
    steps: 12,
    start,
  });

describe("startValue", () => {
  it("is 0 when unset and the snapped number when given", () => {
    expect(startValue(dial())).toBe(0);
    expect(startValue(dial(4.4))).toBe(4);
  });

  it("reads a template from the card's row", () => {
    expect(startValue(dial("{{Health}}"), scope(9))).toBe(9);
    expect(startValue(dial("{{Health}}"), scope("x"))).toBeUndefined();
    expect(startValues([dial("{{Health}}")], scope(""))).toEqual({ j: 0 });
  });
});

describe("fastenerHole", () => {
  it("uses the kind's usual hole unless one is given", () => {
    const hole = (f: Fastener) => fastenerHole(f);
    expect(hole({ kind: "brad" })).toBe(3);
    expect(hole({ kind: "grommet" })).toBe(5);
    expect(hole({ kind: "brad", hole: 2 })).toBe(2);
    expect(hole({ kind: "none", hole: 4 })).toBe(0);
  });

  it("defaults a joint to a brad", () => {
    expect(dial()).toMatchObject({ fastener: { kind: "brad" } });
  });
});
