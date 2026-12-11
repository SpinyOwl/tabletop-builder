import { describe, expect, it } from "vitest";
import type { Column, Row } from "@ttb/core";
import { activeFilters, parseView, PLAIN_VIEW, viewRows } from "./tableView";

const columns: Column[] = [
  { id: "name", name: "Name", type: "text", translatable: false },
  { id: "cost", name: "Cost", type: "number", translatable: false },
];
const row = (id: string, name: string, cost?: number): Row => ({
  id,
  cells: cost === undefined ? { name } : { name, cost },
});
const rows = [
  row("a", "Fireball", 3),
  row("b", "Heal", 10),
  row("c", "Ice wall"),
  row("d", "Haste", 2),
];
const req = { locale: "en", fallback: "en" };
const ids = (list: readonly Row[]) => list.map((r) => r.id);

describe("table view", () => {
  it("keeps the data order without sort or filters", () => {
    expect(viewRows(rows, columns, req, parseView(null))).toBe(rows);
  });

  it("sorts numbers by value with empty cells last, both ways", () => {
    const up = { ...PLAIN_VIEW, sort: { column: "cost", descending: false } };
    expect(ids(viewRows(rows, columns, req, up))).toEqual(["d", "a", "b", "c"]);
    const down = { ...up, sort: { column: "cost", descending: true } };
    expect(ids(viewRows(rows, columns, req, down))).toEqual(["c", "b", "a", "d"]);
  });

  it("keeps rows whose cell contains the filter text, ignoring case", () => {
    const view = { ...PLAIN_VIEW, filters: { name: "ha" } };
    expect(ids(viewRows(rows, columns, req, view))).toEqual(["d"]);
  });

  it("ignores sort and filters of deleted columns", () => {
    const view = {
      ...PLAIN_VIEW,
      sort: { column: "gone", descending: false },
      filters: { gone: "x" },
    };
    expect(viewRows(rows, columns, req, view)).toEqual(rows);
    expect(activeFilters(view, columns)).toBe(0);
  });

  it("drops broken stored views", () => {
    expect(parseView("{")).toEqual(PLAIN_VIEW);
    const raw = '{"sort":{"column":1},"filters":{"a":"","b":"x","c":2},"widths":{"a":120,"b":-1}}';
    expect(parseView(raw)).toEqual({
      sort: null,
      filters: { b: "x" },
      widths: { a: 120 },
      frozen: false,
    });
  });
});
